// The four pages of the dashboard.
import { LAYERS, SUITES } from './data.mjs'
import { columns, donut, legend, pyramid } from './charts.mjs'
import { date, duration, esc, page, percent } from './layout.mjs'

const COVERAGE_TARGET = 80

const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`
const table = (head, rows, attributes = '') =>
  `<div class="scroll"><table ${attributes}><thead><tr>${head
    .map((h) => `<th scope="col">${h}</th>`)
    .join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
const bar = (label, value, max, text, low = false) =>
  `<div class="row"><span>${esc(label)}</span><span class="bar"><i class="${low ? 'low' : ''}" style="width:${
    max ? (value / max) * 100 : 0
  }%"></i></span><b>${text}</b></div>`
const tag = (status) => `<span class="tag ${status}">${status}</span>`
const title = (test) => `${esc(test.group)}: ${esc(test.name)}`
const suiteName = (key) => SUITES.find((s) => s.key === key).name

function release(data) {
  const failed = data.tests.filter((t) => t.status === 'failed').length
  if (data.missing.length) {
    return ['bad', `✕ Release not recommended: no complete result from ${data.missing.join(', ')}`]
  }
  if (failed) return ['bad', `✕ Release not recommended: ${failed} test(s) failed`]
  const warnings = []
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

const audit = (result) => {
  if (!result) return 'not available'
  return result.total
    ? `${result.total} findings (${result.severe} high or critical)`
    : 'no findings'
}

function dashboard(data) {
  const { tests, suites, runs, flaky, coverage } = data
  const count = (status) => tests.filter((t) => t.status === status).length
  const failures = tests.filter((t) => t.status === 'failed')
  const [level, text] = release(data)
  const axe = tests.filter((t) => /\baxe\b/i.test(t.name))
  const maxSeconds = Math.max(...suites.map((s) => s.seconds), 1)
  const states = [
    { label: 'passed', value: count('passed'), color: '--color-success' },
    { label: 'failed', value: failures.length, color: '--color-primary' },
    { label: 'skipped', value: count('skipped'), color: '--color-border-strong' },
  ]
  const layers = LAYERS.map((l) => ({
    name: l.name,
    count: tests.filter((t) => t.layer === l.key).length,
  }))
  const history = runs.slice(-12).map((r) => ({ ...r, label: date(r.time) }))
  const rate = tests.length
    ? Math.floor((count('passed') / (tests.length - count('skipped'))) * 100)
    : 0
  const slowest = [...tests].sort((a, b) => b.seconds - a.seconds).slice(0, 8)

  const kpis = [
    ['Total', tests.length],
    ['Passed', count('passed')],
    ['Failed', count('failed')],
    ['Skipped', count('skipped')],
    ['Flaky', flaky.length],
    ['Duration', duration(suites.reduce((sum, s) => sum + s.seconds, 0))],
  ]

  return page(
    data,
    'dashboard',
    [
      `<div class="status ${level}" role="status">${esc(text)}</div>`,
      `<div class="kpis">${kpis.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>`,
      card(
        'Current failures',
        failures.length
          ? table(
              ['Test', 'Suite', 'Message'],
              failures.map(
                (t) =>
                  `<tr><td>${title(t)}</td><td>${suiteName(t.suite)}</td><td><pre>${esc(t.message.slice(0, 300))}</pre></td></tr>`,
              ),
            )
          : '<p>No failures in this run.</p>',
      ),
      '<div class="grid">',
      card('Test results', donut(states, `${rate} %`, 'passed') + legend(states)),
      card(
        'Coverage',
        coverage
          ? `<div class="rings">${['statements', 'branches', 'functions', 'lines']
              .map((k) => {
                const value = coverage.total[k] ?? 0
                return donut(
                  [
                    { label: 'covered', value, color: '--color-success' },
                    {
                      label: 'open',
                      value: Number((100 - value).toFixed(1)),
                      color: '--color-divider',
                    },
                  ],
                  `${Math.round(value)} %`,
                  k,
                )
              })
              .join(
                '',
              )}</div><p class="hint">Frontend unit tests only, target ${COVERAGE_TARGET} %.</p>`
          : '<p>No coverage data.</p>',
      ),
      card('Testing pyramid', pyramid(layers)),
      card(
        'Results by area',
        table(
          ['Area', 'Tests', 'Passed', 'Failed', 'Time'],
          suites.map(
            (s) =>
              `<tr><td>${s.name}</td><td class="num">${s.total}</td><td class="num">${s.passed}</td><td class="num">${s.failed}</td><td class="num">${duration(s.seconds)}</td></tr>`,
          ),
        ),
      ),
      card(
        'Duration by suite',
        suites.map((s) => bar(s.name, s.seconds, maxSeconds, duration(s.seconds))).join(''),
      ),
      card(
        'Quality',
        [
          `<p>Accessibility checks (axe): ${axe.filter((t) => t.status === 'passed').length} of ${axe.length} passed</p>`,
          `<p>npm audit: ${audit(data.audits.npm)}</p>`,
          `<p>composer audit: ${audit(data.audits.composer)}</p>`,
          '<p class="hint">Passing axe checks do not prove accessibility conformity.</p>',
        ].join(''),
      ),
      card(
        'Tests per run',
        history.length < 2
          ? '<p>The trend needs at least two runs.</p>'
          : columns(
              history,
              (r) => ({ total: r.total, failed: r.failed }),
              String,
              'Tests per run',
            ) + '<p class="hint">Oldest run on the left. Failed tests are the red part on top.</p>',
      ),
      card(
        'Duration per run',
        history.length < 2
          ? '<p>The trend needs at least two runs.</p>'
          : columns(history, (r) => ({ total: r.seconds }), duration, 'Duration per run'),
      ),
      card(
        'Slowest tests',
        table(
          ['Test', 'Time'],
          slowest.map(
            (t) => `<tr><td>${title(t)}</td><td class="num">${t.seconds.toFixed(1)} s</td></tr>`,
          ),
        ),
      ),
      '</div>',
      flaky.length
        ? card('Flaky tests', `<ul>${flaky.map((t) => `<li>${title(t)}</li>`).join('')}</ul>`)
        : '',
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
