import pg from 'pg'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { config } from './config.ts'

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 })

/** Parameterised queries only – never string-concatenated SQL. */
export async function q<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params)
}

/** Applies every migrations/*.sql file once, each in its own transaction. */
export async function migrate(p: pg.Pool = pool) {
  await p.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const dir = join(import.meta.dirname, 'migrations')
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const f of files) {
    const done = await p.query('select 1 from schema_migrations where name = $1', [f])
    if (done.rowCount) continue
    const client = await p.connect()
    try {
      await client.query('begin')
      await client.query(readFileSync(join(dir, f), 'utf8'))
      await client.query('insert into schema_migrations(name) values ($1)', [f])
      await client.query('commit')
      console.log('migrated', f)
    } catch (e) {
      await client.query('rollback')
      throw e
    } finally {
      client.release()
    }
  }
}
