// Reads the inputs of the dashboard: JUnit reports, coverage summary, history and dependency audits.
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const frontend = resolve(import.meta.dirname, '..', '..')
const root = resolve(frontend, '..')
const outDir = join(root, 'test-report')
const resultsDir = join(outDir, 'results')
const historyFile = join(outDir, 'history.jsonl')
const coverageFile = join(outDir, 'coverage', 'coverage-summary.json')

export const SUITES = [
  { key: 'backend', name: 'Backend (PHPUnit)' },
  { key: 'frontend', name: 'Frontend (Vitest)' },
  { key: 'browser', name: 'Browser (Playwright)' },
]
// the Playwright projects, in the order they are shown
export const BROWSERS = [
  { key: 'chromium', name: 'Chromium' },
  { key: 'firefox', name: 'Firefox' },
  { key: 'webkit', name: 'WebKit' },
  { key: 'phone', name: 'Phone (Chromium)' },
]
export const LAYERS = [
  { key: 'e2e', name: 'End to end' },
  { key: 'integration', name: 'Integration' },
  { key: 'unit', name: 'Unit' },
]

const unescapeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const attribute = (attributes, name) => {
  const match = attributes.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))
  return match ? unescapeXml(match[1]) : ''
}

function parseJunit(xml, suite) {
  // CDATA blocks hold console output and may contain text that looks like tags
  const safe = xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, text) => escapeXml(text))
  const tests = []
  // Playwright writes one testsuite per file and project, the project is its hostname
  for (const [, suiteAttributes, suiteBody] of safe.matchAll(
    /<testsuite\b([^>]*)>([\s\S]*?)<\/testsuite>/g,
  )) {
    const browser = suite === 'browser' ? attribute(suiteAttributes, 'hostname') : ''
    for (const [, attributes, body = ''] of suiteBody.matchAll(
      /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g,
    )) {
      const file = (attribute(attributes, 'file') || attribute(attributes, 'classname')).replace(
        /\\/g,
        '/',
      )
      const name = attribute(attributes, 'name')
      const failure = body.match(/<(failure|error)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/)
      const group = file
        .split('/')
        .pop()
        .replace(/\.(php|spec\.ts)$/, '')
      let layer = 'unit'
      if (suite === 'browser') layer = 'e2e'
      else if (suite === 'backend' && /Functional/.test(file)) layer = 'integration'
      tests.push({
        id: [suite, browser, group, name].filter(Boolean).join('|'),
        browser,
        suite,
        layer,
        group,
        name,
        seconds: Number(attribute(attributes, 'time')) || 0,
        status: failure ? 'failed' : /<skipped\b/.test(body) ? 'skipped' : 'passed',
        message: failure
          ? (unescapeXml(failure[3] ?? '').trim() || attribute(failure[2], 'message')).slice(0, 800)
          : '',
      })
    }
  }
  return tests
}

function run(command, cwd) {
  // one command string: npm and composer need the shell on Windows
  return spawnSync(command, { cwd, encoding: 'utf8', shell: true }).stdout
}

function npmAudit() {
  try {
    const found = JSON.parse(run('npm audit --json', frontend)).metadata.vulnerabilities
    return { total: found.total, severe: found.critical + found.high }
  } catch {
    return null
  }
}

function composerAudit() {
  try {
    const report = JSON.parse(run('composer audit --locked --format=json', join(root, 'backend')))
    const found = Object.values(report.advisories).flatMap((list) => Object.values(list))
    const severe = found.filter((a) => ['critical', 'high'].includes(a.severity)).length
    return { total: found.length, severe }
  } catch {
    return null
  }
}

function coverage() {
  if (!existsSync(coverageFile)) return null
  const raw = JSON.parse(readFileSync(coverageFile, 'utf8'))
  const percent = (metric) => (typeof metric.pct === 'number' ? metric.pct : null)
  const row = (metrics) => ({
    statements: percent(metrics.statements),
    branches: percent(metrics.branches),
    functions: percent(metrics.functions),
    lines: percent(metrics.lines),
    open: metrics.statements.total - metrics.statements.covered,
  })
  const prefix = `${frontend.replace(/\\/g, '/')}/`
  return {
    total: row(raw.total),
    files: Object.entries(raw)
      .filter(([path]) => path !== 'total')
      .map(([path, metrics]) => ({
        file: path.replace(/\\/g, '/').replace(prefix, ''),
        ...row(metrics),
      })),
  }
}

export function collect({ record }) {
  const tests = []
  const missing = []
  // one file per suite, so that parallel CI jobs can write their own
  const meta = {}
  for (const suite of SUITES) {
    const file = join(resultsDir, `meta-${suite.key}.json`)
    if (existsSync(file)) meta[suite.key] = JSON.parse(readFileSync(file, 'utf8'))
  }
  if (Object.keys(meta).length === 0) {
    console.error('No results in test-report/results. Run npm run test:report first.')
    process.exit(1)
  }
  const suites = SUITES.map((suite) => {
    const path = join(resultsDir, `${suite.key}.xml`)
    const own = existsSync(path) ? parseJunit(readFileSync(path, 'utf8'), suite.key) : []
    const { seconds = 0, exitCode = 1 } = meta[suite.key] ?? {}
    // a suite without results or with a broken run must never look green
    if (own.length === 0 || (exitCode !== 0 && !own.some((t) => t.status === 'failed'))) {
      missing.push(suite.name)
    }
    tests.push(...own)
    return {
      ...suite,
      seconds,
      total: own.length,
      passed: own.filter((t) => t.status === 'passed').length,
      failed: own.filter((t) => t.status === 'failed').length,
    }
  })

  const git = (command) => (run(`git ${command}`, root) ?? '').trim()
  const info = {
    // in CI the checkout of a pull request has no branch name
    branch:
      process.env.GITHUB_HEAD_REF ||
      process.env.GITHUB_REF_NAME ||
      git('rev-parse --abbrev-ref HEAD'),
    commit: git('rev-parse --short HEAD'),
    dirty: git('status --porcelain --untracked-files=no') !== '',
    created: Date.now(),
  }

  const history = existsSync(historyFile)
    ? readFileSync(historyFile, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : []
  if (record) {
    const entry = {
      time: info.created,
      commit: info.commit,
      dirty: info.dirty,
      seconds: suites.reduce((sum, s) => sum + s.seconds, 0),
      results: Object.fromEntries(tests.map((t) => [t.id, t.status])),
    }
    appendFileSync(historyFile, `${JSON.stringify(entry)}\n`)
    history.push(entry)
  }
  const runs = history.map((h) => {
    const states = Object.values(h.results)
    return {
      ...h,
      total: states.length,
      passed: states.filter((s) => s === 'passed').length,
      failed: states.filter((s) => s === 'failed').length,
    }
  })

  // flaky: passed and failed on the same committed state
  const flaky = tests.filter((t) => {
    const seen = new Set(
      history.filter((h) => h.commit === info.commit && !h.dirty).map((h) => h.results[t.id]),
    )
    return seen.has('passed') && seen.has('failed')
  })

  return {
    outDir,
    tests,
    suites,
    missing,
    runs,
    flaky,
    info,
    coverage: coverage(),
    audits: { npm: npmAudit(), composer: composerAudit() },
  }
}
