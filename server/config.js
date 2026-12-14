import { existsSync, readFileSync } from 'node:fs'

// Settings file: `--env <file>`, else ENV_FILE, else .env. Variables already set (Render) win.
const flag = process.argv.indexOf('--env')
export const envFile = flag > 0 ? process.argv[flag + 1] : process.env.ENV_FILE || '.env'
if (existsSync(envFile)) process.loadEnvFile(envFile)

const env = process.env
const on = (value) => /^(1|true|yes)$/i.test(String(value ?? ''))

/** "Clicksy <hello@x.com>" → { name: 'Clicksy', email: 'hello@x.com' } */
function parseAddress(value) {
  const m = String(value ?? '').match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/)
  return m ? { name: m[1] || 'Clicksy', email: m[2] } : { name: 'Clicksy', email: String(value ?? '').trim() }
}

const from = env.MAIL_FROM || env.SMTP_USER || 'Clicksy <no-reply@clicksy.local>'

// Fail early if DB_SSL_CA points to a missing file.
if (on(env.DB_SSL) && env.DB_SSL_CA && !existsSync(env.DB_SSL_CA)) {
  console.error(`✗ DB_SSL_CA points to "${env.DB_SSL_CA}", but that file does not exist.`)
  process.exit(1)
}

export const config = {
  port: Number(env.PORT || 4000),
  // Maintenance mode: pauses sign-ups, sign-ins and bookings.
  readOnly: on(env.READ_ONLY),
  // Optional key for email-code hashes; derived from DB_PASSWORD when empty.
  codeSecret: env.CODE_SECRET || '',
  production: env.NODE_ENV === 'production',
  db: {
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'clicksy',
    // TiDB Cloud accepts only encrypted connections.
    ssl: on(env.DB_SSL)
      ? {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: true,
          verifyIdentity: true, // also check that the certificate matches DB_HOST
          ...(env.DB_SSL_CA ? { ca: readFileSync(env.DB_SSL_CA) } : {}),
        }
      : undefined,
  },
  owner: {
    name: env.OWNER_NAME || 'Studio Owner',
    email: (env.OWNER_EMAIL || '').trim().toLowerCase(),
    password: env.OWNER_PASSWORD || '',
  },
  mail: {
    // brevo | smtp | console (print only). Picked automatically when empty.
    provider: (env.MAIL_PROVIDER || (env.BREVO_API_KEY ? 'brevo' : env.SMTP_USER ? 'smtp' : 'console')).toLowerCase(),
    from,
    sender: parseAddress(from),
    brevoKey: env.BREVO_API_KEY || '',
    brevoUrl: env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email',
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(env.SMTP_PORT || 465),
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    // Print emails instead of sending them (tests).
    disabled: on(env.MAIL_DISABLED),
  },
}
