const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create members table with branch column
    db.run(`
      CREATE TABLE IF NOT EXISTS members (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'Active',
        branch TEXT DEFAULT 'Maadi'
      )
    `);

    // Create subscriptions table
    db.run(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        member_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        price REAL DEFAULT 0,
        status TEXT DEFAULT 'Active',
        FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
      )
    `);

    // Create attendance table with branch column
    db.run(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        member_id TEXT NOT NULL,
        check_in_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        status TEXT NOT NULL,
        notes TEXT,
        branch TEXT DEFAULT 'Maadi',
        FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
      )
    `);

    // Create simulated WhatsApp log table
    db.run(`
      CREATE TABLE IF NOT EXISTS whatsapp_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        member_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        message TEXT NOT NULL,
        sent_time DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized with branch and whatsapp extensions.');
  });
}

// Helper: Get next member ID (e.g. GYM-1001, GYM-1002)
function getNextMemberId() {
  return new Promise((resolve, reject) => {
    db.get('SELECT id FROM members ORDER BY id DESC LIMIT 1', (err, row) => {
      if (err) {
        return reject(err);
      }
      if (!row) {
        resolve('GYM-1001');
      } else {
        const lastId = row.id; // e.g. "GYM-1005"
        const matches = lastId.match(/GYM-(\d+)/);
        if (matches) {
          const nextNum = parseInt(matches[1], 10) + 1;
          resolve(`GYM-${nextNum}`);
        } else {
          resolve('GYM-1001');
        }
      }
    });
  });
}

module.exports = {
  db,
  getNextMemberId
};
