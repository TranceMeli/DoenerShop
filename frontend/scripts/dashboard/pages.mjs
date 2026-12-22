// The four pages of the dashboard.
import { BROWSERS, LAYERS, SUITES } from './data.mjs'
import { area, columns, donut, legend, pyramid } from './charts.mjs'
import { date, duration, esc, page, percent } from './layout.mjs'

const COVERAGE_TARGET = 80

const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`
const grid = (...cards) => `<div class="grid">${cards.join('')}</div>`
const table = (head, rows, attributes = '') =>
  `<div class="scroll"><table ${attributes}><thead><tr>${head
    .map((h) => `<th scope="col">${h}</th>`)
    .join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
const bar = (label, value, max, text, kind = '') =>
  `<div class="row"><span>${esc(label)}</span><span class="bar"><i class="${kind}" style="width:${
    max ? (value / max) * 100 : 0
  }%"></i></span><b>${text}</b></div>`
const tag = (status, text = status) => `<span class="tag ${status}">${text}</span>`
const browserName = (key) => BROWSERS.find((b) => b.key === key)?.name ?? key
export const rateOf = (tests) => {
  const run = tests.filter((t) => t.status !== 'skipped')
  if (!run.length) return null
  return Math.floor((run.filter((t) => t.status === 'passed').length / run.length) * 1000) / 10
}
const title = (test) =>
  `${test.browser ? `[${esc(browserName(test.browser))}] ` : ''}${esc(test.group)}: ${esc(test.name)}`
const suiteName = (key) => SUITES.find((s) => s.key === key).name

export function release(data) {
  const failed = data.tests.filter((t) => t.status === 'failed').length
  if (data.missing.length) {
    return ['bad', `✕ Release not recommended: no complete result from ${data.missing.join(', ')}`]
  }
  if (failed) return ['bad', `✕ Release not recommended: ${failed} test(s) failed`]
  const warnings = []
  if (data.flaky.length) warnings.push(`${data.flaky.length} flaky test(s)`)
  if (data.coverage && data.coverage.total.statements < COVERAGE_TARGET) {
    warnings.push(`frontend coverage is below ${COVERAGE_TARGET} %`)
  }
  for (const [name, audit] of Object.entries(data.audits)) {
    if (!audit) warnings.push(`${name} audit is not available`)
    else if (audit.severe) warnings.push(`${name} audit has severe findings`)
  }
  if (warnings.length) return ['warn', `! Check before release: ${warnings.join(', ')}`]
  return ['ok', '✓ All tests passed, no open warnings']
}

export const audit = (result) => {
  if (!result) return 'not available'
  return result.total
    ? `${result.total} findings (${result.severe} high or critical)`
    : 'no findings'
}

const bySlowest = (tests) => [...tests].sort((a, b) => b.seconds - a.seconds).slice(0, 8)
const rateCell = (tests) => {
  const rate = rateOf(tests)
  if (rate === null) return tag('skipped', 'no result')
  return tests.some((t) => t.status === 'failed') ? tag('failed', 'red') : tag('passed', 'green')
}
const resultRow = (name, tests, seconds) =>
  `<tr><td>${name}</td><td class="num">${tests.length}</td><td class="num">${tests.filter((t) => t.status === 'failed').length}</td><td class="num">${percent(rateOf(tests))}</td><td class="num">${seconds === null ? '' : duration(seconds)}</td><td>${rateCell(tests)}</td></tr>`
const resultTable = (first, rows) =>
  table([first, 'Tests', 'Failed', 'Pass rate', 'Time', 'Status'], rows)

// only known in CI
function quickLinks(links) {
  const items = [
    ['Workflow run and artifacts', links.run],
    ['Commit', links.commit],
    ['Pull request', links.pullRequest],
    ['Issues', links.issues],
  ].filter(([, url]) => url)
  if (!items.length) return ''
  return card(
    'Quick links',
    `<p class="links">${items.map(([name, url]) => `<a href="${esc(url)}">${name}</a>`).join('')}</p>`,
  )
}

// the start page stays readable even when a whole browser fails, the tests page has everything
function failureList(failures) {
  if (!failures.length) {
    return '<p class="hint">No failures in this run. Failed tests appear here first, with their message.</p>'
  }
  const rows = failures.slice(0, 10).map((t) => {
    const message = t.message.split('\n').filter(Boolean).slice(0, 4).join('\n').slice(0, 300)
    return `<tr><td>${title(t)}</td><td>${suiteName(t.suite)}</td><td><pre>${esc(message)}</pre></td></tr>`
  })
  return (
    table(['Test', 'Suite', 'Message'], rows) +
    `<p class="hint">Showing ${rows.length} of ${failures.length}. <a href="tests.html">All tests with full messages</a></p>`
  )
}

function dashboard(data) {
  const { tests, suites, runs, flaky, coverage } = data
  const count = (status) => tests.filter((t) => t.status === status).length
  const failures = tests.filter((t) => t.status === 'failed')
  const [level, text] = release(data)
  const axe = tests.filter((t) => /\baxe\b/i.test(t.name))
  const browserTests = tests.filter((t) => t.suite === 'browser')
  const scenarios = new Set(browserTests.map((t) => `${t.group}|${t.name}`)).size
  const browsers = BROWSERS.map((b) => ({
    ...b,
    tests: browserTests.filter((t) => t.browser === b.key),
  })).filter((b) => b.tests.length)
  const seconds = suites.reduce((sum, s) => sum + s.seconds, 0)
  const maxSeconds = Math.max(...suites.map((s) => s.seconds), 1)
  const states = [
    { label: 'passed', value: count('passed'), color: '--color-success' },
    { label: 'failed', value: failures.length, color: '--color-primary' },
    { label: 'skipped', value: count('skipped'), color: '--color-border-strong' },
  ]
  // the pyramid counts every scenario once, however many browsers run it
  const layers = LAYERS.map((l) => {
    const own = tests.filter((t) => t.layer === l.key)
    return {
      ...l,
      count: l.key === 'e2e' ? scenarios : own.length,
      rate: percent(rateOf(own)),
    }
  })
  const history = runs.slice(-12).map((r) => ({ ...r, label: date(r.time) }))
  const last = runs.slice(-5)

  const kpis = [
    ['Total', tests.length, '', ''],
    ['Passed', count('passed'), percent(rateOf(tests)), 'ok'],
    ['Failed', failures.length, '', failures.length ? 'bad' : 'ok'],
    ['Skipped', count('skipped'), '', ''],
    ['Flaky', flaky.length, '', flaky.length ? 'bad' : ''],
    ['Duration', duration(seconds), '', ''],
  ]
  const coverageRings = () =>
    `<div class="rings">${['statements', 'branches', 'functions', 'lines']
      .map((k) => {
        const value = coverage.total[k] ?? 0
        const parts = [
          { label: 'covered', value, color: '--color-success' },
          { label: 'open', value: Number((100 - value).toFixed(1)), color: '--color-divider' },
        ]
        return donut(parts, `${Math.round(value)} %`, k)
      })
      .join('')}</div><p class="hint">Frontend unit tests only, target ${COVERAGE_TARGET} %.</p>`

  return page(
    data,
    'dashboard',
    [
      `<div class="status ${level}" role="status"><i aria-hidden="true">${text[0]}</i>${esc(text.slice(2))}</div>`,
      `<div class="kpis">${kpis.map(([k, v, sub, kind]) => `<div class="kpi ${kind}"><small>${k}</small><strong>${v}</strong><span>${sub}</span></div>`).join('')}</div>`,
      last.length > 1
        ? `<p class="trend">Last ${last.length} runs: ${last.map((r) => `${r.passed} of ${r.total}`).join(' → ')} passed. <a href="runs.html">All runs</a></p>`
        : '',
      card('Current failures', failureList(failures)),
      grid(
        card(
          'Results by area',
          resultTable(
            'Area',
            suites.map((s) =>
              resultRow(
                s.name,
                tests.filter((t) => t.suite === s.key),
                s.seconds,
              ),
            ),
          ),
        ),
        card(
          'Results by browser',
          resultTable(
            'Browser',
            browsers.map((b) =>
              resultRow(
                b.name,
                b.tests,
                b.tests.reduce((sum, t) => sum + t.seconds, 0),
              ),
            ),
          ) + `<p class="hint">${scenarios} scenarios, each run in every browser.</p>`,
        ),
      ),
      flaky.length
        ? card(
            'Flaky tests',
            `<ul>${flaky.map((t) => `<li>${title(t)}</li>`).join('')}</ul><p class="hint">These tests failed and passed on the same code.</p>`,
          )
        : '',
      quickLinks(data.info.links),
      '<h2 class="section">More detail</h2>',
      grid(
        card('Test results', donut(states, percent(rateOf(tests)), 'passed') + legend(states)),
        card(
          'Testing pyramid',
          pyramid(layers) +
            '<p class="hint">A wider bar means more tests, the percentage is the pass rate of the layer.</p>',
        ),
      ),
      card('Coverage', coverage ? coverageRings() : '<p>No coverage data.</p>'),
      grid(
        card(
          'Trend over the runs',
          history.length < 2
            ? '<p class="hint">The trend needs at least two runs.</p>'
            : `<h3>Tests per run</h3>${columns(history, 'Tests per run')}<h3>Duration per run</h3>${area(history, duration, 'Duration per run')}<p class="hint">Oldest run on the left. Failed tests are the red part of a column.</p>`,
        ),
        card(
          'Slowest tests',
          table(
            ['Test', 'Time'],
            bySlowest(tests).map(
              (t) => `<tr><td>${title(t)}</td><td class="num">${t.seconds.toFixed(1)} s</td></tr>`,
            ),
          ),
        ),
      ),
      grid(
        card(
          'Duration by suite',
          suites
            .map((s) => bar(s.name, s.seconds, maxSeconds, duration(s.seconds), 'time'))
            .join(''),
        ),
        card(
          'Quality',
          table(
            ['Check', 'Result'],
            [
              `<tr><td>Accessibility checks (axe)</td><td class="num">${axe.filter((t) => t.status === 'passed').length} of ${axe.length} passed</td></tr>`,
              `<tr><td>npm audit</td><td class="num">${audit(data.audits.npm)}</td></tr>`,
              `<tr><td>composer audit</td><td class="num">${audit(data.audits.composer)}</td></tr>`,
            ],
          ) + '<p class="hint">Passing axe checks do not prove accessibility conformity.</p>',
        ),
      ),
    ].join('\n'),
  )
}

const FILTER_SCRIPT = `
const search = document.getElementById('q'), selects = [...document.querySelectorAll('.filter select')]
const rows = [...document.querySelector('#list tbody').rows]
function apply() {
  const text = search.value.trim().toLowerCase()
  let shown = 0
  for (const row of rows) {
    const match = (!text || row.textContent.toLowerCase().includes(text))
      && selects.every((s) => !s.value || row.dataset[s.id] === s.value)
    row.hidden = !match
    if (match) shown++
  }
  document.getElementById('count').textContent = 'Showing ' + shown + ' of ' + rows.length + ' tests'
}
search.addEventListener('input', apply)
selects.forEach((s) => s.addEventListener('change', apply))
apply()
`

function testList(data) {
  const select = (id, label, options) =>
    `<select id="${id}" aria-label="${label}"><option value="">All ${label}</option>${options
      .map((o) => `<option value="${o.key}">${o.name}</option>`)
      .join('')}</select>`
  const states = ['passed', 'failed', 'skipped'].map((s) => ({ key: s, name: s }))
  const rank = { failed: 0, skipped: 1, passed: 2 }
  const sorted = [...data.tests].sort((a, b) => rank[a.status] - rank[b.status])
  const rows = sorted.map(
    (t) =>
      `<tr data-suite="${t.suite}" data-layer="${t.layer}" data-status="${t.status}"><td>${tag(t.status)}</td><td>${title(t)}${
        t.message ? `<pre>${esc(t.message)}</pre>` : ''
      }</td><td>${suiteName(t.suite)}</td><td>${t.layer}</td><td class="num">${t.seconds.toFixed(2)} s</td></tr>`,
  )
  return page(
    data,
    'tests',
    card(
      'All tests',
      `<div class="filter"><input id="q" type="search" aria-label="Search tests" placeholder="Search tests">${select('suite', 'suites', SUITES)}${select('layer', 'layers', LAYERS)}${select('status', 'states', states)}</div><p id="count" class="hint" role="status"></p>${table(['Status', 'Test', 'Suite', 'Layer', 'Time'], rows, 'id="list"')}`,
    ),
    FILTER_SCRIPT,
  )
}

function coveragePage(data) {
  const files = [...(data.coverage?.files ?? [])].sort((a, b) => b.open - a.open)
  const rows = files.map(
    (f) =>
      `<tr><td>${esc(f.file)}</td>${['statements', 'branches', 'functions', 'lines']
        .map((k) => `<td class="num">${percent(f[k])}</td>`)
        .join('')}<td class="num">${f.open}</td></tr>`,
  )
  return page(
    data,
    'coverage',
    card(
      'Coverage by file',
      files.length
        ? `<p class="hint">Frontend unit tests only, most untested statements first. Screens covered by the browser tests show up as untested here.</p>${table(['File', 'Statements', 'Branches', 'Functions', 'Lines', 'Open'], rows)}`
        : '<p>No coverage data.</p>',
    ),
  )
}

function runsPage(data) {
  const rows = [...data.runs]
    .reverse()
    .map(
      (r) =>
        `<tr><td>${esc(date(r.time))}</td><td>${esc(r.commit)}${r.dirty ? ' (changed)' : ''}</td><td class="num">${r.total}</td><td class="num">${r.passed}</td><td class="num">${r.failed}</td><td class="num">${duration(r.seconds)}</td></tr>`,
    )
  return page(
    data,
    'runs',
    card(
      'History of runs',
      table(['Time', 'Commit', 'Tests', 'Passed', 'Failed', 'Duration'], rows),
    ),
  )
}

export const renderers = { dashboard, tests: testList, coverage: coveragePage, runs: runsPage }
