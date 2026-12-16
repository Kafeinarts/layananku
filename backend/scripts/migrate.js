/**
 * Layananku — Migration runner
 * Jalankan: npm run migrate (dari folder frontend)
 *
 * Membaca DATABASE_URL dari frontend/.env dan menjalankan
 * semua file SQL di backend/supabase/migrations/ secara berurutan.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../frontend/.env') })

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')

const DATABASE_URL = process.env.DATABASE_URL

if (!DATABASE_URL) {
  console.error('\n[error] DATABASE_URL belum diisi di frontend/.env')
  console.error('  Ambil dari: Supabase Dashboard → Project Settings → Database → Connection string → URI')
  process.exit(1)
}

const MIGRATIONS_DIR = path.resolve(__dirname, '../supabase/migrations')

async function run () {
  console.log('╔══════════════════════════════════════╗')
  console.log('║   Layananku — Migration Runner        ║')
  console.log('╚══════════════════════════════════════╝\n')

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  })

  try {
    await client.connect()
    console.log('  ✓ Terhubung ke database\n')

    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort()

    if (!files.length) {
      console.log('  ℹ Tidak ada file migrasi ditemukan.')
      return
    }

    for (const file of files) {
      const filePath = path.join(MIGRATIONS_DIR, file)
      const sql = fs.readFileSync(filePath, 'utf8')
      process.stdout.write(`  → ${file} … `)
      try {
        await client.query(sql)
        console.log('✓')
      } catch (e) {
        console.log('✗')
        console.error(`\n[error] Gagal menjalankan ${file}:`)
        console.error(`  ${e.message}`)
        process.exit(1)
      }
    }

    console.log('\n  ✓ Semua migrasi berhasil dijalankan.')
  } finally {
    await client.end()
  }
}

run()
