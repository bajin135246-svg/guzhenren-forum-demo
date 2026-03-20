const express = require('express');
const bcrypt = require('bcryptjs');
const { requireAuth } = require('../middleware/auth');

module.exports = (db) => {
  const router = express.Router();

  router.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/forum');
    res.render('login', { title: '登录' });
  });

  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      req.session.error = '用户名或密码不对哦～';
      return res.redirect('/login');
    }
    req.session.user = {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      role: user.role
    };
    req.session.success = '欢迎回来！';
    res.redirect('/forum');
  });

  router.get('/register', (req, res) => {
    if (req.session.user) return res.redirect('/forum');
    res.render('register', { title: '注册' });
  });

  router.post('/register', (req, res) => {
    const { username, email, password, password2 } = req.body;
    if (password !== password2) {
      req.session.error = '两次密码不一致～';
      return res.redirect('/register');
    }
    if (username.length < 2 || username.length > 20) {
      req.session.error = '用户名请 2～20 个字符';
      return res.redirect('/register');
    }
    const hash = bcrypt.hashSync(password, 10);
    try {
      db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(username, email, hash);
    } catch (e) {
      if (e.message.includes('UNIQUE') || e.message.includes('SQLITE_CONSTRAINT')) {
        req.session.error = '用户名或邮箱已被使用～';
        return res.redirect('/register');
      }
      throw e;
    }
    req.session.success = '注册成功！请登录～';
    res.redirect('/login');
  });

  router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/forum');
  });

  return router;
};
