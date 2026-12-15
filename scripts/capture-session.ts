import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { PLATFORM_BY_ID, PLATFORMS } from './registry.ts'

async function main() {
  const id = process.argv[2]
  if (!id) {
    console.error('Usage: npm run session -- <platform-id>')
    console.error(`Platforms: ${PLATFORMS.map((platform) => platform.id).join(', ')}`)
    process.exitCode = 1
    return
  }

  const platform = PLATFORM_BY_ID.get(id)
  if (!platform) {
    console.error(`Unknown platform: ${id}`)
    console.error(`Platforms: ${PLATFORMS.map((item) => item.id).join(', ')}`)
    process.exitCode = 1
    return
  }

  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(platform.url, { waitUntil: 'domcontentloaded', timeout: 60000 })

  console.log(`Log in to ${platform.name} in the opened browser.`)
  console.log('When the session is ready, press Enter here to save the storage state.')
  await new Promise<void>((resolve) => {
    process.stdin.resume()
    process.stdin.once('data', () => resolve())
  })

  mkdirSync('.sessions', { recursive: true })
  const path = `.sessions/${id}.json`
  await context.storageState({ path })
  await browser.close()
  console.log(`Saved ${path}`)
  console.log(`Add it as a GitHub secret named MOREIGGA_SESSION_${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}, or run locally with the file present.`)
}

void main().catch((error) => {
  console.error('[session] capture failed:', error)
  process.exit(1)
})
