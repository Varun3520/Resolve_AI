import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema.js';
import path from 'path';

// Use a local sqlite file for development persistence
const sqlitePath = path.resolve(process.cwd(), 'sqlite.db');

export const client = createClient({
  url: `file:${sqlitePath}`,
});

export const db = drizzle(client, { schema });
