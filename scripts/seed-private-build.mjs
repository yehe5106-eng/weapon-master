import { readFileSync, writeFileSync } from 'node:fs'
import { parseGameBackup } from '../src/save.ts'

const [backupPath] = process.argv.slice(2)
if (!backupPath || process.argv.length !== 3) throw new Error('Usage: npm run build:private -- <backupPath>')

const game = parseGameBackup(readFileSync(backupPath, 'utf8'))
const pagePath = new URL('../build/index.html', import.meta.url)
const page = readFileSync(pagePath, 'utf8')
if (!page.includes('</body>') || page.includes('id="initial-game-backup"')) throw new Error('Expected an unseeded build/index.html.')

const json = JSON.stringify(game).replaceAll('<', '\\u003c')
const seed = `<script type="application/json" id="initial-game-backup">${json}</script>`
writeFileSync(pagePath, page.replace('</body>', () => `  ${seed}\n</body>`))
