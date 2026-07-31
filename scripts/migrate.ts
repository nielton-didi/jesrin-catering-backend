import * as fs from 'fs';
import * as path from 'path';
import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL is not set in .env');
  process.exit(1);
}

// URL-encode the password segment so special chars like # don't break parsing.
function encodeDbUrl(url: string): string {
  return url.replace(
    /^(postgres(?:ql)?:\/\/[^:]+:)([^@]+)(@.+)$/,
    (_, scheme, password, rest) =>
      `${scheme}${encodeURIComponent(password)}${rest}`,
  );
}

const MIGRATIONS = ['001_init.sql', '002_attendance_resource.sql'];

async function migrate() {
  const client = new Client({ connectionString: encodeDbUrl(DATABASE_URL!) });
  await client.connect();

  for (const file of MIGRATIONS) {
    const sqlPath = path.join(__dirname, '../supabase/migrations', file);
    console.log(`Running migration: ${file}`);
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    try {
      await client.query(sql);
      console.log(`  ✓ ${file} completed.`);
    } catch (err: any) {
      console.error(`  ✗ ${file} failed:`, err.message);
      await client.end();
      process.exit(1);
    }
  }

  await client.end();
  console.log('All migrations completed successfully.');
}

migrate();
