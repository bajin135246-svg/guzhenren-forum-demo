const express = require('express');
const { requireAuth } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();

  router.get('/forum/:slug/thread/new', requireAuth, (req, res) => {
    const board = db.prepare('SELECT * FROM boards WHERE slug = ?').get(req.params.slug);
    if (!board) return res.redirect('/forum');
    res.render('thread/new', { title: '发帖', board });
  });

  router.post('/forum/:slug/thread/new', requireAuth, (req, res) => {
    const board = db.prepare('SELECT * FROM boards WHERE slug = ?').get(req.params.slug);
    if (!board) return res.redirect('/forum');
    const { title, content } = req.body;
    if (!title || !content) {
      req.session.error = '标题和内容不能为空～';
      return res.redirect('back');
    }
    db.prepare(`
      INSERT INTO threads (board_id, user_id, title, content) VALUES (?, ?, ?, ?)
    `).run(board.id, req.session.user.id, title.trim(), content.trim());
    req.session.success = '发帖成功！';
    res.redirect(`/forum/${board.slug}`);
  });

  router.get('/thread/:id', (req, res) => {
    const thread = db.prepare(`
      SELECT t.*, u.username, u.avatar, u.id AS author_id, b.name AS board_name, b.slug AS board_slug
      FROM threads t
      JOIN users u ON t.user_id = u.id
      JOIN boards b ON t.board_id = b.id
      WHERE t.id = ?
    `).get(req.params.id);
    if (!thread) return res.redirect('/forum');
    db.prepare('UPDATE threads SET view_count = view_count + 1 WHERE id = ?').run(thread.id);
    thread.view_count += 1;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = 20;
    const offset = (page - 1) * perPage;
    const posts = db.prepare(`
      SELECT p.*, u.username, u.avatar, u.id AS user_id
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.thread_id = ?
      ORDER BY p.id ASC
      LIMIT ? OFFSET ?
    `).all(thread.id, perPage, offset);
    const totalPosts = db.prepare('SELECT COUNT(*) as c FROM posts WHERE thread_id = ?').get(thread.id).c;
    const totalPages = Math.ceil((totalPosts + 1) / perPage);
    res.render('thread/view', {
      title: thread.title,
      thread,
      posts,
      page,
      totalPages,
      totalPosts: totalPosts + 1
    });
  });

  router.post('/thread/:id/reply', requireAuth, (req, res) => {
    const thread = db.prepare('SELECT * FROM threads WHERE id = ?').get(req.params.id);
    if (!thread) return res.redirect('/forum');
    if (thread.is_locked) {
      req.session.error = '该帖已锁定～';
      return res.redirect('back');
    }
    const content = (req.body.content || '').trim();
    if (!content) {
      req.session.error = '回复内容不能为空～';
      return res.redirect('back');
    }
    db.prepare('INSERT INTO posts (thread_id, user_id, content) VALUES (?, ?, ?)').run(thread.id, req.session.user.id, content);
    db.prepare('UPDATE threads SET reply_count = reply_count + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(thread.id);
    req.session.success = '回复成功！';
    res.redirect(`/thread/${thread.id}`);
  });

  router.get('/thread/:id/edit', requireAuth, (req, res) => {
    const thread = db.prepare(`
      SELECT t.*, b.slug AS board_slug FROM threads t JOIN boards b ON t.board_id = b.id WHERE t.id = ?
    `).get(req.params.id);
    if (!thread) return res.redirect('/forum');
    if (thread.user_id !== req.session.user.id && req.session.user.role !== 'admin') {
      req.session.error = '只能编辑自己的帖子哦～';
      return res.redirect(`/thread/${thread.id}`);
    }
    res.render('thread/edit', { title: '编辑帖子', thread });
  });

  router.post('/thread/:id/edit', requireAuth, (req, res) => {
    const thread = db.prepare('SELECT * FROM threads WHERE id = ?').get(req.params.id);
    if (!thread) return res.redirect('/forum');
    if (thread.user_id !== req.session.user.id && req.session.user.role !== 'admin') {
      req.session.error = '只能编辑自己的帖子哦～';
      return res.redirect(`/thread/${thread.id}`);
    }
    const { title, content } = req.body;
    db.prepare('UPDATE threads SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(title.trim(), content.trim(), thread.id);
    req.session.success = '编辑成功！';
    res.redirect(`/thread/${thread.id}`);
  });

  return router;
};
