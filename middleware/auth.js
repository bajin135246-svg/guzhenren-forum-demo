function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.session.error = '请先登录哦～';
    return res.redirect('/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    req.session.error = '需要管理员权限';
    return res.redirect('/forum');
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
