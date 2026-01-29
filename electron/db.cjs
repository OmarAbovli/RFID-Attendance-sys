const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

const dbPath = path.join(app.getPath('userData'), 'center.db');
const db = new Database(dbPath);

function initDB() {
    db.exec(`
    CREATE TABLE IF NOT EXISTS Students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE,
      name TEXT NOT NULL,
      group_name TEXT,
      parent_phone TEXT,
      rfid_id TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS Attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER,
      date TEXT,
      time TEXT,
      status TEXT,
      FOREIGN KEY(student_id) REFERENCES Students(id)
    );

    CREATE TABLE IF NOT EXISTS Exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      date TEXT,
      max_score INTEGER
    );

    CREATE TABLE IF NOT EXISTS Grades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER,
      exam_id INTEGER,
      score INTEGER,
      notified_wa INTEGER DEFAULT 0,
      FOREIGN KEY(student_id) REFERENCES Students(id),
      FOREIGN KEY(exam_id) REFERENCES Exams(id)
    );

    CREATE TABLE IF NOT EXISTS MessageQueue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT,
      message TEXT,
      status TEXT DEFAULT 'PENDING',
      attempts INTEGER DEFAULT 0
    );
  `);
}

module.exports = {
    db,
    initDB
};
