import { client, db } from './index.js';
import { users } from './schema.js';
import bcrypt from 'bcryptjs';

export async function runMigrations() {
  console.log('Running database schema synchronization and migrations...');

  // 1. Enable foreign keys
  await client.execute('PRAGMA foreign_keys = ON;');

  // 2. Base tables
  await client.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      role TEXT NOT NULL,
      property_id TEXT,
      room_number TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL,
      name TEXT NOT NULL
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS grievances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      property_id TEXT NOT NULL REFERENCES properties(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      department_id TEXT NOT NULL REFERENCES departments(id),
      status TEXT NOT NULL,
      room_number TEXT NOT NULL,
      contact_method TEXT DEFAULT 'In-app',
      attachment_url TEXT,
      attachment_name TEXT,
      attachment_type TEXT,
      attachment_size INTEGER,
      ai_category TEXT,
      ai_priority TEXT,
      ai_department_id TEXT,
      ai_department_name TEXT,
      ai_sentiment TEXT,
      ai_summary TEXT,
      ai_reasoning TEXT,
      ai_analyzed_at INTEGER,
      ai_model TEXT,
      rag_recommendation TEXT,
      rag_policy_basis TEXT,
      rag_sources TEXT,
      rag_analyzed_at INTEGER,
      agent_recommendation TEXT,
      agent_actions TEXT,
      agent_escalation TEXT,
      agent_guest_response TEXT,
      agent_sources TEXT,
      agent_analyzed_at INTEGER,
      agent_model TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      resolved_at INTEGER
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS grievance_history (
      id TEXT PRIMARY KEY,
      grievance_id TEXT NOT NULL REFERENCES grievances(id),
      action TEXT NOT NULL,
      status TEXT,
      changed_by TEXT NOT NULL,
      timestamp INTEGER NOT NULL
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS ai_recommendations (
      id TEXT PRIMARY KEY,
      grievance_id TEXT NOT NULL REFERENCES grievances(id),
      summary TEXT NOT NULL,
      recommended_department TEXT,
      recommended_priority TEXT,
      recommended_actions TEXT,
      escalation TEXT,
      guest_response_draft TEXT,
      policy_sources TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_by TEXT,
      reviewed_at INTEGER,
      review_notes TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      grievance_id TEXT NOT NULL REFERENCES grievances(id),
      sender_id TEXT NOT NULL REFERENCES users(id),
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      message TEXT NOT NULL,
      is_internal INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      read_at INTEGER
    );
  `);

  // 3. Check for existing columns and safely add any missing ones via ALTER TABLE
  const grievancesTableInfo = await client.execute('PRAGMA table_info(grievances);');
  const existingGrievanceCols = new Set(grievancesTableInfo.rows.map((r: any) => r.name));

  const missingGrievanceCols: [string, string][] = [
    ['contact_method', "TEXT DEFAULT 'In-app'"],
    ['attachment_url', 'TEXT'],
    ['attachment_name', 'TEXT'],
    ['attachment_type', 'TEXT'],
    ['attachment_size', 'INTEGER'],
    ['ai_category', 'TEXT'],
    ['ai_priority', 'TEXT'],
    ['ai_department_id', 'TEXT'],
    ['ai_department_name', 'TEXT'],
    ['ai_sentiment', 'TEXT'],
    ['ai_summary', 'TEXT'],
    ['ai_reasoning', 'TEXT'],
    ['ai_analyzed_at', 'INTEGER'],
    ['ai_model', 'TEXT'],
    ['rag_recommendation', 'TEXT'],
    ['rag_policy_basis', 'TEXT'],
    ['rag_sources', 'TEXT'],
    ['rag_citations', 'TEXT'],
    ['rag_analyzed_at', 'INTEGER'],
    ['agent_recommendation', 'TEXT'],
    ['rag_policy_excerpts', 'TEXT'],
    ['agent_actions', 'TEXT'],
    ['agent_escalation', 'TEXT'],
    ['agent_guest_response', 'TEXT'],
    ['agent_sources', 'TEXT'],
    ['agent_analyzed_at', 'INTEGER'],
    ['agent_model', 'TEXT'],
    ['resolved_at', 'INTEGER'],
  ];

  for (const [colName, colDef] of missingGrievanceCols) {
    if (!existingGrievanceCols.has(colName)) {
      try {
        await client.execute(`ALTER TABLE grievances ADD COLUMN ${colName} ${colDef};`);
        console.log(`Added column ${colName} to grievances table.`);
      } catch (err: any) {
        console.warn(`Could not add column ${colName}:`, err.message);
      }
    }
  }

  // Check users table for password_hash
  const usersTableInfo = await client.execute('PRAGMA table_info(users);');
  const existingUserCols = new Set(usersTableInfo.rows.map((r: any) => r.name));
  if (!existingUserCols.has('password_hash')) {
    try {
      await client.execute('ALTER TABLE users ADD COLUMN password_hash TEXT;');
      console.log('Added column password_hash to users table.');
    } catch (err: any) {
      console.warn('Could not add column password_hash to users:', err.message);
    }
  }

  // 4. Create indexes
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_grievances_user_id ON grievances(user_id);',
    'CREATE INDEX IF NOT EXISTS idx_grievances_status ON grievances(status);',
    'CREATE INDEX IF NOT EXISTS idx_grievances_department_id ON grievances(department_id);',
    'CREATE INDEX IF NOT EXISTS idx_grievance_history_grievance_id ON grievance_history(grievance_id);',
    'CREATE INDEX IF NOT EXISTS idx_ai_recommendations_grievance_id ON ai_recommendations(grievance_id);',
    'CREATE INDEX IF NOT EXISTS idx_messages_grievance_id ON messages(grievance_id);',
  ];

  for (const idxSql of indexes) {
    try {
      await client.execute(idxSql);
    } catch (e: any) {
      console.warn('Index creation warning:', e.message);
    }
  }

  // 5. Ensure default seeded users have valid password hashes
  const allUsers = await client.execute('SELECT id, email, password_hash FROM users;');
  for (const u of allUsers.rows) {
    if (!u.password_hash) {
      const defaultPassword = u.email === 'admin@grandmetropolitan.com' ? 'admin123' : 'guest123';
      const hash = bcrypt.hashSync(defaultPassword, 10);
      await client.execute({
        sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
        args: [hash, u.id as string]
      });
      console.log(`Initialized password hash for user: ${u.email} (default: ${defaultPassword})`);
    }
  }

  console.log('Database migrations completed successfully.');
}
