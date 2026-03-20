const express = require('express');

module.exports = (db) => {
  const router = express.Router();

  router.get('/forum', (req, res) => {
    const boards = db.prepare(`
      SELECT b.*,
        (SELECT COUNT(*) FROM threads WHERE board_id = b.id) AS thread_count,
        (SELECT title FROM threads WHERE board_id = b.id ORDER BY updated_at DESC LIMIT 1) AS last_thread_title,
        (SELECT datetime(MAX(updated_at)) FROM threads WHERE board_id = b.id) AS last_activity
      FROM boards b
      ORDER BY b.sort_order ASC, b.id ASC
    `).all();
    res.render('forum/index', { title: '论坛首页', boards });
  });

  router.get('/forum/:slug', (req, res) => {
    const board = db.prepare('SELECT * FROM boards WHERE slug = ?').get(req.params.slug);
    if (!board) return res.redirect('/forum');
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = 15;
    const offset = (page - 1) * perPage;
    const threads = db.prepare(`
      SELECT t.*, u.username, u.avatar,
        (SELECT COUNT(*) FROM posts WHERE thread_id = t.id) AS post_count
      FROM threads t
      JOIN users u ON t.user_id = u.id
      WHERE t.board_id = ?
      ORDER BY t.is_pinned DESC, t.updated_at DESC
      LIMIT ? OFFSET ?
    `).all(board.id, perPage, offset);
    const total = db.prepare('SELECT COUNT(*) as c FROM threads WHERE board_id = ?').get(board.id).c;
    const totalPages = Math.ceil(total / perPage);
    res.render('forum/board', {
      title: board.name,
      board,
      threads,
      page,
      totalPages,
      total
    });
  });

  return router;
};
