// The short version of the dashboard as Markdown. GitHub shows it on the summary page of a run.
import { BROWSERS, SUITES } from './data.mjs'
import { duration, percent } from './layout.mjs'
import { audit, rateOf, release } from './pages.mjs'

const LIGHTS = { ok: '🟢', warn: '🟡', bad: '🔴' }
const MAX_FAILURES = 20

// test names and messages must not break the table or turn into markup
const cell = (value) =>
  String(value)
    .replace(/\s+/g, ' ')
    .replace(/[\\`*_[\]<>|]/g, (c) => `&#${c.charCodeAt(0)};`)
    .trim()
const table = (head, align, rows) =>
  [head, align, ...rows].map((columns) => `| ${columns.join(' | ')} |`).join('\n')
const link = (text, url) => (url ? `[${text}](${url})` : text)
const area = (test) => {
  const suite = SUITES.find((s) => s.key === test.suite).name
  const browser = BROWSERS.find((b) => b.key === test.browser)?.name
  return browser ? `${suite}, ${browser}` : suite
}
const source = (test, links) => {
  const name = test.path.split('/').pop() + (test.line ? `:${test.line}` : '')
  const anchor = test.line ? `#L${test.line}` : ''
  return link(cell(name), links.source && `${links.source}/${test.path}${anchor}`)
}

function trend(runs) {
  if (runs.length < 2) return ''
  const [before, last] = runs.slice(-2)
  const change = (value, format) =>
    value === 0 ? 'unchanged' : `${value > 0 ? '+' : '-'}${format(Math.abs(value))}`
  return [
    'Compared with the run before:',
    `tests ${change(last.total - before.total, String)},`,
    `failed ${change(last.failed - before.failed, String)},`,
    `duration ${change(Math.round(last.seconds - before.seconds), duration)}.`,
  ].join(' ')
}

export function markdown(data) {
  const { tests, suites, flaky, runs, coverage, info } = data
  const { links } = info
  const count = (status) => tests.filter((t) => t.status === status).length
  const failures = tests.filter((t) => t.status === 'failed')
  const [level, text] = release(data)
  const light = (own) => {
    if (rateOf(own) === null) return '🔴 no result'
    if (own.some((t) => t.status === 'failed')) return '🔴 failed'
    return own.some((t) => flaky.includes(t)) ? '⚠️ flaky' : '🟢 passed'
  }
  const areaRow = (name, own, seconds) => [
    name,
    own.length,
    percent(rateOf(own)),
    duration(seconds),
    light(own),
  ]
  const browsers = BROWSERS.map((b) => ({
    ...b,
    tests: tests.filter((t) => t.browser === b.key),
  })).filter((b) => b.tests.length)
  const slowest = [...tests].sort((a, b) => b.seconds - a.seconds).slice(0, 5)

  const head = [
    links.run && `**Run:** ${link(`#${info.runNumber}`, links.run)}`,
    `**Branch:** ${cell(info.branch)}`,
    `**Commit:** ${link(info.commit, links.commit)}`,
    links.pullRequest && `**Pull request:** ${link('open', links.pullRequest)}`,
    `**Environment:** ${info.environment}`,
    `**Time:** ${new Date(info.created).toISOString().slice(0, 16).replace('T', ' ')} UTC`,
  ].filter(Boolean)
  const quick = [
    links.run && link('Workflow run', links.run),
    links.run && `${link('Artifacts', `${links.run}#artifacts`)} (dashboard and Playwright report)`,
    links.dashboard && link('Published dashboard of main', links.dashboard),
    links.issues && link('Issues', links.issues),
  ].filter(Boolean)

  const blocks = [
    '# 🧪 Test dashboard',
    `> ${head.join(' · ')}`,
    `## ${LIGHTS[level]} ${cell(text.slice(2))}`,
    table(
      ['Total', '✅ Passed', '❌ Failed', '⏭️ Skipped', '⚠️ Flaky', '⏱️ Duration'],
      Array(6).fill(':--:'),
      [
        [
          tests.length,
          `${count('passed')} (${percent(rateOf(tests))})`,
          failures.length,
          count('skipped'),
          flaky.length,
          duration(suites.reduce((sum, s) => sum + s.seconds, 0)),
        ],
      ],
    ),
    trend(runs),
    '## Failures',
    failures.length
      ? table(
          ['Test', 'Area', 'Message', 'File'],
          Array(4).fill('---'),
          failures
            .slice(0, MAX_FAILURES)
            .map((t) => [cell(t.name), area(t), cell(t.message.slice(0, 200)), source(t, links)]),
        )
      : 'No failures in this run.',
    failures.length > MAX_FAILURES
      ? `Showing ${MAX_FAILURES} of ${failures.length}, the dashboard has all of them.`
      : '',
    flaky.length ? '## ⚠️ Flaky tests' : '',
    flaky.length
      ? `These tests failed and passed on the same code.\n\n${flaky
          .map((t) => `- ${cell(t.name)} (${area(t)}, ${source(t, links)})`)
          .join('\n')}`
      : '',
    '## Areas',
    table(
      ['Area', 'Tests', 'Pass rate', 'Duration', 'Status'],
      ['---', '--:', '--:', '--:', '---'],
      suites.map((s) =>
        areaRow(
          s.name,
          tests.filter((t) => t.suite === s.key),
          s.seconds,
        ),
      ),
    ),
    quick.length ? `## 🔗 Quick links\n\n${quick.map((q) => `- ${q}`).join('\n')}` : '',
    '<details><summary>More detail: browsers, coverage, audits, slowest tests</summary>',
    browsers.length
      ? table(
          ['Browser', 'Tests', 'Pass rate', 'Duration', 'Status'],
          ['---', '--:', '--:', '--:', '---'],
          browsers.map((b) =>
            areaRow(
              b.name,
              b.tests,
              b.tests.reduce((sum, t) => sum + t.seconds, 0),
            ),
          ),
        )
      : '',
    table(
      ['Quality', 'Result'],
      ['---', '--:'],
      [
        ...['statements', 'branches', 'functions', 'lines'].map((k) => [
          `Frontend coverage, ${k}`,
          percent(coverage?.total[k] ?? null),
        ]),
        ['npm audit', audit(data.audits.npm)],
        ['composer audit', audit(data.audits.composer)],
      ],
    ),
    table(
      ['Slowest tests', 'Area', 'Time'],
      ['---', '---', '--:'],
      slowest.map((t) => [cell(t.name), area(t), duration(t.seconds)]),
    ),
    '</details>',
  ]
  return `${blocks.filter(Boolean).join('\n\n')}\n`
}
