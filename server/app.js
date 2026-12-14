import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { authRouter, loadUser } from './auth.js'
import { bookingsRouter } from './bookings.js'
import { config } from './config.js'
import { pool } from './db.js'
import { packagesRouter } from './packages.js'

// Changes on every start, so /api/health shows which server instance answered.
const BOOT_ID = randomBytes(4).toString('hex')
const VERSION = (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7)

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  // Behind Render's proxy: use the visitor's real IP (the rate limiter depends on it).
  if (config.production) app.set('trust proxy', 1)
  app.use(express.json({ limit: '50kb' }))

  // Health check used by Render: the app is up and can reach the database.
  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1')
      res.setHeader('Cache-Control', 'no-store')
      res.json({ ok: true, readOnly: config.readOnly, version: VERSION, boot: BOOT_ID })
    } catch {
      res.status(503).json({ ok: false })
    }
  })

  // Maintenance mode: reads still work, writes are refused.
  if (config.readOnly) {
    app.use('/api', (req, res, next) => {
      if (req.method === 'GET' || req.method === 'HEAD') return next()
      res.status(503).json({ error: 'maintenance' })
    })
  }

  app.use('/api', loadUser)
  app.use('/api/auth', authRouter)
  app.use('/api', bookingsRouter)
  app.use('/api', packagesRouter)
  app.use('/api', (_req, res) => res.status(404).json({ error: 'notFound' }))

  // After `npm run build`, the same server also serves the website.
  const dist = fileURLToPath(new URL('../dist', import.meta.url))
  if (existsSync(dist)) {
    // File names contain a content hash, so they can be cached for a year.
    app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y' }))
    app.use(express.static(dist, { index: false }))
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache')
      res.sendFile('index.html', { root: dist })
    })
  } else if (config.production) {
    console.warn('⚠  dist/ is missing — run `npm run build` before `npm start`.')
  }

  app.use((err, _req, res, _next) => {
    console.error('✗', err.message)
    res.status(500).json({ error: 'server' })
  })
  return app
}
