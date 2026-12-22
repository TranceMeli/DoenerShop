// Runs the test suites with JUnit reports and coverage, then builds the dashboard.
//   npm run test:report                      all suites and the dashboard
//   node scripts/test-report.mjs backend     only the named suites, used by the CI jobs
// Output goes to ../test-report/ (git ignored). The dashboard is built even when a suite fails.
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const frontend = resolve(import.meta.dirname, '..')
const root = resolve(frontend, '..')
const out = join(root, 'test-report')
const results = join(out, 'results')

mkdirSync(results, { recursive: true })

const file = (name) => join(results, name)
const suites = [
  {
    key: 'backend',
    cwd: join(root, 'backend'),
    command: `php bin/phpunit --log-junit "${file('backend.xml')}"`,
  },
  {
    key: 'frontend',
    cwd: frontend,
    command: [
      'npx vitest run --reporter=default --reporter=junit',
      `--outputFile.junit="${file('frontend.xml')}"`,
      '--coverage.enabled --coverage.include="src/**/*.{ts,vue}"',
      '--coverage.reporter=json-summary',
      `--coverage.reportsDirectory="${join(out, 'coverage')}"`,
    ].join(' '),
  },
  {
    key: 'browser',
    cwd: frontend,
    command: 'npx playwright test --reporter=list,junit,json,html',
    env: {
      PLAYWRIGHT_JUNIT_OUTPUT_FILE: file('browser.xml'),
      PLAYWRIGHT_JSON_OUTPUT_FILE: file('browser.json'),
      // outside of test-report/, traces and screenshots are not published
      PLAYWRIGHT_HTML_OUTPUT_DIR: join(root, 'playwright-report'),
      PLAYWRIGHT_HTML_OPEN: 'never',
    },
  },
]

const wanted = process.argv.slice(2)
const selected = suites.filter((s) => wanted.length === 0 || wanted.includes(s.key))
if (selected.length === 0) {
  console.error(`Unknown suite. Use one of: ${suites.map((s) => s.key).join(', ')}`)
  process.exit(1)
}

let failed = false
for (const suite of selected) {
  // old results must never count for this run
  rmSync(file(`${suite.key}.xml`), { force: true })
  rmSync(file(`${suite.key}.json`), { force: true })
  rmSync(file(`meta-${suite.key}.json`), { force: true })
  if (suite.key === 'frontend') rmSync(join(out, 'coverage'), { recursive: true, force: true })
  console.log(`\n=== ${suite.key} ===`)
  const start = Date.now()
  const run = spawnSync(suite.command, {
    cwd: suite.cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...suite.env },
  })
  writeFileSync(
    file(`meta-${suite.key}.json`),
    JSON.stringify({ seconds: (Date.now() - start) / 1000, exitCode: run.status ?? 1 }),
  )
  failed ||= run.status !== 0
}
if (wanted.length > 0) process.exit(failed ? 1 : 0)

console.log('\n=== dashboard ===')
const dashboard = spawnSync('node scripts/test-dashboard.mjs --record', {
  cwd: frontend,
  stdio: 'inherit',
  shell: true,
})
process.exit(failed || dashboard.status !== 0 ? 1 : 0)
