const express = require('express');
const { requireAdmin } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();

  router.use(requireAdmin);

  router.get('/admin', (req, res) => {
    const stats = {
      users: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
      threads: db.prepare('SELECT COUNT(*) as c FROM threads').get().c,
      posts: db.prepare('SELECT COUNT(*) as c FROM posts').get().c,
      boards: db.prepare('SELECT COUNT(*) as c FROM boards').get().c
    };
    const recentThreads = db.prepare(`
      SELECT t.id, t.title, t.is_pinned, t.is_locked, t.created_at, u.username, b.name AS board_name, b.slug AS board_slug
      FROM threads t
      JOIN users u ON t.user_id = u.id
      JOIN boards b ON t.board_id = b.id
      ORDER BY t.created_at DESC
      LIMIT 10
    `).all();
    res.render('admin/dashboard', { title: '管理后台', stats, recentThreads });
  });

  router.get('/admin/users', (req, res) => {
    const users = db.prepare(`
      SELECT u.id, u.username, u.email, u.role, u.created_at,
        (SELECT COUNT(*) FROM threads WHERE user_id = u.id) AS thread_count,
        (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS post_count
      FROM users u
      ORDER BY u.created_at DESC
    `).all();
    res.render('admin/users', { title: '用户管理', users });
  });

  router.post('/admin/users/:id/role', (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      req.session.error = '无效的角色';
      return res.redirect('/admin/users');
    }
    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!target) return res.redirect('/admin/users');
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    req.session.success = '角色已更新';
    res.redirect('/admin/users');
  });

  router.post('/admin/users/:id/delete', (req, res) => {
    const { id } = req.params;
    const target = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id);
    if (!target) return res.redirect('/admin/users');

    if (parseInt(id, 10) === req.session.user.id) {
      req.session.error = '不能删除当前登录账号';
      return res.redirect('/admin/users');
    }

    if (target.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get().c;
      if (adminCount <= 1) {
        req.session.error = '至少需要保留一位司律使';
        return res.redirect('/admin/users');
      }
    }

    db.prepare('DELETE FROM likes WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM notifications WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM posts WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM threads WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM users WHERE id = ?').run(id);

    req.session.success = '该蛊师已除名';
    res.redirect('/admin/users');
  });

  router.get('/admin/boards', (req, res) => {
    const boards = db.prepare(`
      SELECT b.*, (SELECT COUNT(*) FROM threads WHERE board_id = b.id) AS thread_count
      FROM boards b
      ORDER BY b.sort_order ASC, b.id ASC
    `).all();
    res.render('admin/boards', { title: '版块管理', boards });
  });

  router.post('/admin/boards/:id', (req, res) => {
    const { id } = req.params;
    const { name, slug, description, icon, sort_order } = req.body;
    const board = db.prepare('SELECT id FROM boards WHERE id = ?').get(id);
    if (!board) return res.redirect('/admin/boards');
    db.prepare('UPDATE boards SET name = ?, slug = ?, description = ?, icon = ?, sort_order = ? WHERE id = ?')
      .run((name || '').trim(), (slug || '').trim(), (description || '').trim(), (icon || '📌').trim(), parseInt(sort_order) || 0, id);
    req.session.success = '版块已更新';
    res.redirect('/admin/boards');
  });

  router.get('/admin/threads', (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = 20;
    const offset = (page - 1) * perPage;
    const threads = db.prepare(`
      SELECT t.id, t.title, t.is_pinned, t.is_locked, t.reply_count, t.view_count, t.created_at,
        u.username, b.name AS board_name, b.slug AS board_slug
      FROM threads t
      JOIN users u ON t.user_id = u.id
      JOIN boards b ON t.board_id = b.id
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `).all(perPage, offset);
    const total = db.prepare('SELECT COUNT(*) as c FROM threads').get().c;
    const totalPages = Math.ceil(total / perPage);
    res.render('admin/threads', { title: '主题管理', threads, page, totalPages, total });
  });

  router.post('/admin/threads/:id/pin', (req, res) => {
    const thread = db.prepare('SELECT id FROM threads WHERE id = ?').get(req.params.id);
    if (!thread) return res.redirect('/admin/threads');
    const current = db.prepare('SELECT is_pinned FROM threads WHERE id = ?').get(thread.id);
    db.prepare('UPDATE threads SET is_pinned = ? WHERE id = ?').run(current.is_pinned ? 0 : 1, thread.id);
    req.session.success = current.is_pinned ? '已取消置顶' : '已置顶';
    res.redirect(req.headers.referer || '/admin/threads');
  });

  router.post('/admin/threads/:id/lock', (req, res) => {
    const thread = db.prepare('SELECT id FROM threads WHERE id = ?').get(req.params.id);
    if (!thread) return res.redirect('/admin/threads');
    const current = db.prepare('SELECT is_locked FROM threads WHERE id = ?').get(thread.id);
    db.prepare('UPDATE threads SET is_locked = ? WHERE id = ?').run(current.is_locked ? 0 : 1, thread.id);
    req.session.success = current.is_locked ? '已解锁' : '已锁定';
    res.redirect(req.headers.referer || '/admin/threads');
  });

  router.post('/admin/threads/:id/delete', (req, res) => {
    const { id } = req.params;
    const thread = db.prepare('SELECT id, board_id FROM threads WHERE id = ?').get(id);
    if (!thread) return res.redirect('/admin/threads');
    db.prepare('DELETE FROM posts WHERE thread_id = ?').run(id);
    db.prepare('DELETE FROM threads WHERE id = ?').run(id);
    req.session.success = '主题已删除';
    res.redirect('/admin/threads');
  });

  return router;
};
