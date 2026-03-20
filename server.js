const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'kawaii-forum-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

function escapeHtml(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.success = req.session.success;
  res.locals.error = req.session.error;
  res.locals.escapeHtml = escapeHtml;
  req.session.success = null;
  req.session.error = null;
  next();
});

async function start() {
  const db = await require('./db').init();
  app.use('/', require('./routes/auth')(db));
  app.use('/', require('./routes/forum')(db));
  app.use('/', require('./routes/thread')(db));
  app.use('/', require('./routes/user')(db));
  app.use('/', require('./routes/admin')(db));

  app.get('/', (req, res) => res.redirect('/forum'));

  app.use((req, res) => {
    res.status(404).render('404', { title: '找不到页面' });
  });

  app.listen(PORT, () => {
    console.log(`\n🌸 可爱二次元论坛已启动: http://localhost:${PORT}\n`);
  });
}

start().catch((err) => { console.error(err); process.exit(1); });
