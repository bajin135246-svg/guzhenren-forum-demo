const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { requireAuth } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();

  const avatarDir = path.join(__dirname, '..', 'public', 'uploads', 'avatars');
  fs.mkdirSync(avatarDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, avatarDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext) ? ext : '.png';
      cb(null, `avatar-${req.session.user.id}-${Date.now()}${safeExt}`);
    }
  });

  const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if ((file.mimetype || '').startsWith('image/')) return cb(null, true);
      cb(new Error('仅可上传画像文件（png/jpg/webp/gif）'));
    }
  });

  router.get('/user/:id', (req, res) => {
    const user = db.prepare('SELECT id, username, avatar, bio, created_at FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.redirect('/forum');
    const threadCount = db.prepare('SELECT COUNT(*) as c FROM threads WHERE user_id = ?').get(user.id).c;
    const postCount = db.prepare('SELECT COUNT(*) as c FROM posts WHERE user_id = ?').get(user.id).c;
    const recentThreads = db.prepare(`
      SELECT t.id, t.title, t.created_at, b.slug AS board_slug
      FROM threads t JOIN boards b ON t.board_id = b.id
      WHERE t.user_id = ? ORDER BY t.created_at DESC LIMIT 10
    `).all(user.id);
    res.render('user/profile', {
      title: user.username + ' 的主页',
      profileUser: user,
      threadCount,
      postCount,
      recentThreads
    });
  });

  router.get('/profile', requireAuth, (req, res) => {
    res.redirect(`/user/${req.session.user.id}`);
  });

  router.get('/profile/edit', requireAuth, (req, res) => {
    const user = db.prepare('SELECT id, username, email, avatar, bio FROM users WHERE id = ?').get(req.session.user.id);
    res.render('user/edit', { title: '编辑资料', user });
  });

  router.post('/profile/edit', requireAuth, (req, res) => {
    upload.single('avatar')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          req.session.error = '画像过大，请控制在 10MB 以内';
        } else {
          req.session.error = err.message || '画像上传失败';
        }
        return res.redirect('/profile/edit');
      }

      const { bio } = req.body;
      const bioText = (bio || '').trim().slice(0, 500);

      if (req.file) {
        const avatarPath = `/uploads/avatars/${req.file.filename}`;
        db.prepare('UPDATE users SET bio = ?, avatar = ? WHERE id = ?').run(bioText, avatarPath, req.session.user.id);
        if (req.session.user) req.session.user.avatar = avatarPath;
      } else {
        db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bioText, req.session.user.id);
      }

      req.session.success = '名帖已刻录';
      res.redirect('/profile');
    });
  });

  router.get('/search', (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) return res.render('search', { title: '搜索', results: [], q: '' });
    const threads = db.prepare(`
      SELECT t.id, t.title, t.created_at, t.reply_count, t.view_count,
        b.slug AS board_slug, b.name AS board_name, u.username
      FROM threads t
      JOIN boards b ON t.board_id = b.id
      JOIN users u ON t.user_id = u.id
      WHERE t.title LIKE ? OR t.content LIKE ?
      ORDER BY t.updated_at DESC LIMIT 50
    `).all(`%${q}%`, `%${q}%`);
    res.render('search', { title: '搜索: ' + q, results: threads, q });
  });

  const BING_SEARCH_URL = 'https://www.bing.com/search?q=';

  router.get('/search/web', (req, res) => {
    const q = (req.query.q || '').trim();
    const iframeSrc = q ? BING_SEARCH_URL + encodeURIComponent(q) : '';
    const qEncoded = encodeURIComponent(q);
    res.render('search/web', {
      title: q ? '全网搜索: ' + q : '全网搜索',
      q,
      qEncoded,
      iframeSrc
    });
  });

  return router;
};
