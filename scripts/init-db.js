const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'forum.db');

const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar TEXT DEFAULT '/images/avatar-default.svg',
    bio TEXT DEFAULT '',
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    icon TEXT DEFAULT '📌',
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS threads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_pinned INTEGER DEFAULT 0,
    is_locked INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (board_id) REFERENCES boards(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    thread_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (thread_id) REFERENCES threads(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    thread_id INTEGER,
    post_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (thread_id) REFERENCES threads(id),
    FOREIGN KEY (post_id) REFERENCES posts(id)
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    link TEXT DEFAULT '',
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS idx_threads_board ON threads(board_id);
  CREATE INDEX IF NOT EXISTS idx_posts_thread ON posts(thread_id);
  CREATE INDEX IF NOT EXISTS idx_threads_updated ON threads(updated_at DESC);
`;

async function main() {
  const SQL = await initSqlJs();
  const db = fs.existsSync(dbPath) ? new SQL.Database(fs.readFileSync(dbPath)) : new SQL.Database();
  db.exec(schema);

  const boardCount = db.exec('SELECT COUNT(*) as c FROM boards');
  if (!boardCount.length || boardCount[0].values[0][0] === 0) {
    db.run(`
      INSERT INTO boards (name, slug, description, icon, sort_order) VALUES
      ('天元宝鉴', 'announce', '宗门告示、版本异动、同道会规', '📜', 0),
      ('炼蛊秘录', 'tactics', '蛊方推演、杀招拆解、实战搭配', '🧪', 1),
      ('五域战报', 'operators', '流派对抗、强者排行、跨域见闻', '⚔️', 2),
      ('传承与洞天', 'lore', '传承线索、秘境考据、历史争鸣', '🏯', 3),
      ('福地杂谈', 'base', '资源经营、日常闲谈、趣闻轶事', '🪙', 4),
      ('同人绘卷', 'art', '同人图文、角色二创、名场面复刻', '🖋️', 5)
    `);
  }
  const userCount = db.exec('SELECT COUNT(*) as c FROM users');
  if (!userCount.length || userCount[0].values[0][0] === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.run('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)', ['admin', 'admin@forum.local', hash, 'admin']);
  }

  fs.writeFileSync(dbPath, Buffer.from(db.export()));
  db.close();
  console.log('✅ 数据库初始化完成！forum.db 已创建。');
}

main().catch((err) => { console.error(err); process.exit(1); });
