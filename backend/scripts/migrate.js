/**
 * Layananku — Migration runner
 * Jalankan dari root project: npm run migrate
 *
 * Membaca DATABASE_URL dari backend/.env (fallback ke frontend/.env)
 * dan menjalankan semua file SQL di backend/supabase/migrations/ secara berurutan.
 */

const fs   = require('fs')
const path = require('path')

// Baca backend/.env dulu, fallback ke frontend/.env
const backendEnvPath  = path.resolve(__dirname, '../../backend/.env')
const frontendEnvPath = path.resolve(__dirname, '../../frontend/.env')
const envPath = fs.existsSync(backendEnvPath) ? backendEnvPath : frontendEnvPath
require('dotenv').config({ path: envPath })

const { Client } = require('pg')

const DATABASE_URL = process.env.DATABASE_URL

if (!DATABASE_URL) {
  console.error('\n[error] DATABASE_URL belum diisi di backend/.env')
  console.error('  Ambil dari: Supabase Dashboard → Project Settings → Database → Connection string → URI')
  process.exit(1)
}

const MIGRATIONS_DIR = path.resolve(__dirname, '../supabase/migrations')

async function run () {
  console.log('╔════════════════════════════════════════╗')
  console.log('║   Layananku — Migration Runner          ║')
  console.log('╚════════════════════════════════════════╝\n')
  console.log(`  .env   : ${envPath}`)
  console.log(`  DB     : ${DATABASE_URL.replace(/:([^:@]+)@/, ':****@')}\n`)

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
      console.log('  ℹ Tidak ada file migrasi ditemukan di:', MIGRATIONS_DIR)
      return
    }

    console.log(`  Menjalankan ${files.length} file migrasi:\n`)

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
