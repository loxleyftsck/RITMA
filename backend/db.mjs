import { DatabaseSync } from 'node:sqlite';
import { encryptedConnection, isPlainDatabase } from './storage.mjs';

export function openDatabase(file, key = null) {
  if (key && isPlainDatabase(file)) throw new Error('Migrate the legacy database before starting LUNARA.');
  const db = key ? encryptedConnection(file, key) : new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;');
  if (file !== ':memory:') db.exec('PRAGMA journal_mode=WAL;');
  db.exec('BEGIN IMMEDIATE');
  try {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version > 8) throw new Error('Unsupported LUNARA database version');
    if (version === 0) db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, recovery TEXT NOT NULL,
      name TEXT NOT NULL, motion INTEGER NOT NULL DEFAULT 0, tracking TEXT NOT NULL DEFAULT 'cycle',
      consent_at TEXT, onboarding_complete INTEGER NOT NULL DEFAULT 0,
      cycle_length INTEGER, period_length INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS cycles (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      start_date TEXT NOT NULL, end_date TEXT, PRIMARY KEY(user_id,start_date),
      CHECK(end_date IS NULL OR end_date >= start_date)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS mood_logs (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, date TEXT NOT NULL,
      mood TEXT NOT NULL, energy INTEGER, stress INTEGER, PRIMARY KEY(user_id,date)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS journal_logs (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, date TEXT NOT NULL,
      note TEXT NOT NULL, PRIMARY KEY(user_id,id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS symptom_logs (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL, date TEXT NOT NULL,
      time TEXT NOT NULL, name TEXT NOT NULL, severity TEXT NOT NULL, PRIMARY KEY(user_id,id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sleep_logs (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, date TEXT NOT NULL,
      minutes INTEGER NOT NULL, quality TEXT NOT NULL, PRIMARY KEY(user_id,date)
    ) STRICT;
    `);
    if (version < 2) db.exec(`
      ALTER TABLE cycles ADD COLUMN source TEXT NOT NULL DEFAULT 'legacy'
        CHECK(source IN ('legacy','range','start-only'));
      PRAGMA user_version=2;
    `);
    if (version < 3) db.exec(`
      CREATE TABLE ai_threads (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        revision INTEGER NOT NULL DEFAULT 0
      ) STRICT;
      CREATE TABLE ai_turns (
        user_id TEXT NOT NULL REFERENCES ai_threads(user_id) ON DELETE CASCADE,
        id TEXT NOT NULL, question TEXT NOT NULL, reply TEXT NOT NULL, language TEXT NOT NULL,
        history_used INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL,
        PRIMARY KEY(user_id,id)
      ) STRICT;
      PRAGMA user_version=3;
    `);
    if (version < 4) db.exec(`
      ALTER TABLE sessions ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
      UPDATE sessions SET last_seen=CAST(strftime('%s','now') AS INTEGER)*1000,
        expires=min(expires,CAST(strftime('%s','now') AS INTEGER)*1000+43200000);
      CREATE TABLE privacy_events (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, action TEXT NOT NULL,
        policy TEXT NOT NULL, happened_at TEXT NOT NULL
      ) STRICT;
      CREATE INDEX privacy_user_idx ON privacy_events(user_id);
      INSERT INTO privacy_events SELECT id,'granted','tracking-v1',consent_at FROM users WHERE consent_at IS NOT NULL;
      CREATE TABLE audit_events (
        happened_at TEXT NOT NULL, event TEXT NOT NULL, outcome TEXT NOT NULL, subject TEXT
      ) STRICT;
      CREATE INDEX audit_subject_idx ON audit_events(subject);
      CREATE INDEX audit_time_idx ON audit_events(happened_at);
      PRAGMA user_version=4;
    `);
    if (version < 5) db.exec(`
      ALTER TABLE users ADD COLUMN goal_mode TEXT NOT NULL DEFAULT 'cycle'
        CHECK(goal_mode IN ('cycle','ttc','pregnancy'));
      ALTER TABLE users ADD COLUMN pregnancy_start TEXT;
      ALTER TABLE users ADD COLUMN reminder_time TEXT;
      CREATE TABLE IF NOT EXISTS fertility_logs (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        bbt REAL,
        mucus TEXT,
        lh TEXT,
        flow TEXT,
        PRIMARY KEY(user_id, date)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS partner_shares (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS partner_shares_token_idx ON partner_shares(token);
      PRAGMA user_version=5;
    `);
    if (version < 6) db.exec(`
      ALTER TABLE users ADD COLUMN perimenopause_mode INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN ui_language TEXT NOT NULL DEFAULT 'en' CHECK(ui_language IN ('en','id'));
      CREATE TABLE IF NOT EXISTS pregnancy_checklists (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        item_id TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        PRIMARY KEY(user_id, item_id)
      ) STRICT;
      PRAGMA user_version=6;
    `);
    if (version < 7) db.exec(`
      ALTER TABLE users ADD COLUMN contraception_method TEXT NOT NULL DEFAULT 'none'
        CHECK(contraception_method IN ('none','pill','patch','ring','injection','iud','implant','condom'));
      ALTER TABLE users ADD COLUMN hormonal_no_bleed INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN pin_hash TEXT;
      CREATE TABLE IF NOT EXISTS daily_habits (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        water_glasses INTEGER,
        weight_kg REAL,
        intimacy TEXT CHECK(intimacy IS NULL OR intimacy IN ('protected','unprotected','none')),
        tags TEXT NOT NULL DEFAULT '[]',
        PRIMARY KEY(user_id, date)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS medication_logs (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        id TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL CHECK(category IN ('contraception','supplement','pain','other')),
        status TEXT NOT NULL CHECK(status IN ('taken','missed')),
        PRIMARY KEY(user_id, id)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS kick_logs (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        id TEXT NOT NULL,
        date TEXT NOT NULL,
        started_at TEXT NOT NULL,
        kicks INTEGER NOT NULL CHECK(kicks >= 1 AND kicks <= 200),
        duration_sec INTEGER NOT NULL CHECK(duration_sec >= 0 AND duration_sec <= 7200),
        PRIMARY KEY(user_id, id)
      ) STRICT;
      PRAGMA user_version=7;
    `);
    if (version < 8) db.exec(`
      ALTER TABLE users ADD COLUMN irregular_mode INTEGER NOT NULL DEFAULT 0;
      PRAGMA user_version=8;
    `);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
  return db;
}
