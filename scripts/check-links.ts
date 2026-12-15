import { PLATFORMS } from './registry.ts'

const ALLOWED = new Set([401, 403, 405, 429])
const TIMEOUT_MS = 20_000
const RETRIES = 2

async function check(url: string): Promise<number | 'ERR'> {
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
          accept: 'text/html,application/xhtml+xml',
        },
      })
      if (res.status >= 500 && attempt < RETRIES) continue
      return res.status
    } catch {
      if (attempt === RETRIES) return 'ERR'
    }
  }
  return 'ERR'
}

function isFailure(status: number | 'ERR') {
  if (status === 'ERR') return true
  if (status >= 200 && status < 300) return false
  return !ALLOWED.has(status)
}

async function main() {
  const results = await Promise.all(
    PLATFORMS.map(async (platform) => ({
      id: platform.id,
      url: platform.payoutUrl,
      status: await check(platform.payoutUrl),
    })),
  )

  for (const row of results) {
    const ok = !isFailure(row.status)
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(row.status).padEnd(4)} ${row.id.padEnd(18)} ${row.url}`)
  }

  const failures = results.filter((row) => isFailure(row.status))
  console.log(`\n${results.length - failures.length}/${results.length} payout links healthy`)

  if (failures.length > 0) {
    console.log('Broken payout links:')
    for (const row of failures) console.log(`- ${row.id}: ${row.url} (${row.status})`)
    process.exitCode = 1
  }
}

void main()
