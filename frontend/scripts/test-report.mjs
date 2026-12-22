// Runs all three test suites with JUnit reports and coverage, then builds the dashboard.
//   npm run test:report
// Output goes to ../test-report/ (git ignored). The dashboard is built even when a suite fails.
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const frontend = resolve(import.meta.dirname, '..')
const root = resolve(frontend, '..')
const out = join(root, 'test-report')
const results = join(out, 'results')

// old results must never count for this run
rmSync(results, { recursive: true, force: true })
rmSync(join(out, 'coverage'), { recursive: true, force: true })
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
    command: 'npx playwright test --reporter=list,junit',
    env: { PLAYWRIGHT_JUNIT_OUTPUT_FILE: file('browser.xml') },
  },
]

const meta = { suites: {} }
let failed = false
for (const suite of suites) {
  console.log(`\n=== ${suite.key} ===`)
  const start = Date.now()
  const run = spawnSync(suite.command, {
    cwd: suite.cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...suite.env },
  })
  meta.suites[suite.key] = { seconds: (Date.now() - start) / 1000, exitCode: run.status ?? 1 }
  failed ||= run.status !== 0
}
writeFileSync(file('meta.json'), JSON.stringify(meta, null, 2))

console.log('\n=== dashboard ===')
const dashboard = spawnSync('node scripts/test-dashboard.mjs --record', {
  cwd: frontend,
  stdio: 'inherit',
  shell: true,
})
process.exit(failed || dashboard.status !== 0 ? 1 : 0)
