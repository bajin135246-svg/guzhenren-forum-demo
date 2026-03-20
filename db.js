const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'forum.db');
let SQL = null;
let db = null;

function save() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function wrapStmt(stmt, saveDb) {
  return {
    get: (...params) => {
      stmt.bind(params);
      const row = stmt.step() ? stmt.getAsObject() : null;
      stmt.reset();
      return row;
    },
    all: (...params) => {
      stmt.bind(params);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.reset();
      return rows;
    },
    run: (...params) => {
      stmt.bind(params);
      stmt.step();
      stmt.reset();
      if (saveDb) save();
      return { changes: db.getRowsModified(), lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0] };
    }
  };
}

function createWrapper(nativeDb) {
  return {
    prepare: (sql) => {
      const stmt = nativeDb.prepare(sql);
      const isModify = /^\s*(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)/i.test(sql.trim());
      return wrapStmt(stmt, isModify);
    },
    exec: (sql) => {
      nativeDb.run(sql);
      save();
    },
    close: () => nativeDb.close()
  };
}

async function init() {
  if (db) return createWrapper(db);
  SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buf = fs.readFileSync(dbPath);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }
  return createWrapper(db);
}

module.exports = { init, save: () => save(), _getNative: () => db };
