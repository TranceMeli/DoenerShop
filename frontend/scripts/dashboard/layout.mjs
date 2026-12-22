// Shared frame of all pages: header, navigation and styles. The colors come from the design tokens
// of the app, so the dashboard has no color values of its own.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const PAGES = [
  { key: 'dashboard', file: 'index.html', name: 'Dashboard' },
  { key: 'tests', file: 'tests.html', name: 'Tests' },
  { key: 'coverage', file: 'coverage.html', name: 'Coverage' },
  { key: 'runs', file: 'runs.html', name: 'Runs' },
]

const tokens = readFileSync(
  join(import.meta.dirname, '..', '..', 'src', 'styles', 'tokens.css'),
  'utf8',
)

export const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
export const percent = (n) => (n === null ? 'n/a' : `${Number(n.toFixed(1))} %`)
export const duration = (s) =>
  s >= 60
    ? `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s`
    : `${s.toFixed(s < 10 ? 1 : 0)} s`
export const date = (ms) =>
  new Date(ms).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

const STYLES = `
${tokens.slice(tokens.indexOf(':root'), tokens.indexOf('.kitchen-theme'))}
* { box-sizing: border-box; }
body { margin: 0; background: var(--color-bg); color: var(--color-text); font: 15px/1.5 system-ui, "Segoe UI", sans-serif; }
a { color: var(--color-text); }
:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 2px; }
header { background: var(--color-text); color: var(--color-bg); padding: 14px 24px 10px; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
h1 { margin: 0; font-size: 18px; }
header .meta { flex: 1; font-size: 13px; }
.pill { font-size: 12px; font-weight: 700; padding: 3px 12px; border-radius: 999px; background: var(--color-success); color: var(--color-on-primary); }
.pill.bad { background: var(--color-primary); }
nav { flex-basis: 100%; display: flex; gap: 4px; flex-wrap: wrap; }
nav a { color: var(--color-bg); padding: 6px 14px; border-radius: 8px; text-decoration: none; }
nav a[aria-current="page"] { background: var(--color-surface); color: var(--color-text); font-weight: 600; }
main { max-width: 1100px; margin: 0 auto; padding: 20px 16px 24px; display: grid; gap: 14px; }
footer { text-align: center; font-size: 12px; color: var(--color-text-muted); padding: 0 16px 24px; }
h2 { margin: 0 0 10px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--color-text-muted); }
h3 { margin: 12px 0 2px; font-size: 13px; }
.section { margin: 10px 0 0; font-size: 16px; text-transform: none; letter-spacing: 0; color: var(--color-text); }
.card { background: var(--color-on-primary); border: 1px solid var(--color-divider); border-radius: 12px; padding: 14px 16px; min-width: 0; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); gap: 14px; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.kpi { background: var(--color-on-primary); border: 1px solid var(--color-divider); border-left: 4px solid var(--color-border-strong); border-radius: 10px; padding: 10px 14px; }
.kpi.ok { border-left-color: var(--color-success); }
.kpi.bad { border-left-color: var(--color-primary); }
.kpi small { display: block; text-transform: uppercase; letter-spacing: .05em; font-size: 11px; color: var(--color-text-muted); }
.kpi strong { font-size: 26px; font-weight: 600; }
.kpi span { display: block; font-size: 12px; color: var(--color-text-muted); }
.status { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-radius: 12px; border: 1px solid; font-size: 18px; font-weight: 700; }
.status i { flex: none; width: 30px; height: 30px; border-radius: 50%; border: 2px solid; display: flex; align-items: center; justify-content: center; font-style: normal; }
.status.ok { background: var(--color-selected-bg); border-color: var(--color-success); }
.status.warn { background: var(--color-surface); border-color: var(--color-border-strong); }
.status.bad { background: var(--color-primary); border-color: var(--color-primary); color: var(--color-on-primary); }
.links { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 0; font-size: 14px; }
.trend { margin: 0; font-size: 14px; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--color-divider); vertical-align: top; }
th { font-size: 12px; color: var(--color-text-muted); }
tbody tr:nth-child(even) td { background: var(--color-bg); }
td:first-child { overflow-wrap: anywhere; }
.num { text-align: right; white-space: nowrap; }
pre { white-space: pre-wrap; font-size: 12px; background: var(--color-divider); padding: 8px; border-radius: 6px; margin: 6px 0 0; }
.row { display: grid; grid-template-columns: 150px 1fr 90px; gap: 10px; align-items: center; margin: 7px 0; font-size: 13px; }
.row b { text-align: right; }
.bar { background: var(--color-divider); border-radius: 5px; height: 10px; overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--color-success); border-radius: 5px; }
.bar i.time { background: var(--color-border-strong); }
.tag { display: inline-block; padding: 0 9px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; border: 1px solid var(--color-success); background: var(--color-selected-bg); }
.tag.failed { background: var(--color-primary); border-color: var(--color-primary); color: var(--color-on-primary); }
.tag.skipped { border-color: var(--color-border-strong); background: var(--color-surface); }
.filter { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.filter input, .filter select { height: 38px; border: 1.5px solid var(--color-border-strong); border-radius: 8px; padding: 0 10px; font: inherit; background: var(--color-bg); }
.filter input { flex: 1; min-width: 180px; }
.donut { display: block; width: 100%; max-width: 170px; margin: 0 auto; }
svg { display: block; width: 100%; height: auto; }
svg text { text-anchor: middle; font-size: 10px; fill: var(--color-text-muted); }
svg text.value { font-size: 11px; font-weight: 700; fill: var(--color-text); }
svg text.big { font-size: 22px; font-weight: 700; fill: var(--color-text); }
.gridline { stroke: var(--color-divider); }
.line { fill: none; stroke: var(--color-border-strong); stroke-width: 2.5; stroke-linejoin: round; }
.area { fill: var(--color-surface); fill-opacity: .5; }
.point { fill: var(--color-on-primary); stroke: var(--color-border-strong); stroke-width: 2.5; }
.rings { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; font-size: 13px; }
.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; }
.pyramid { display: flex; justify-content: space-between; gap: 8px; margin: 0 auto 5px; padding: 7px 12px; border-radius: 6px; font-size: 13px; white-space: nowrap; }
.pyramid.e2e { background: var(--color-pressed); color: var(--color-on-primary); }
.pyramid.integration { background: var(--color-surface); }
.pyramid.unit { background: var(--color-selected-bg); border: 1px solid var(--color-success); }
.hint { font-size: 12px; color: var(--color-text-muted); margin: 8px 0 0; }
@media (max-width: 600px) { .row { grid-template-columns: 110px 1fr 70px; } .rings { grid-template-columns: repeat(2, 1fr); } }
`

export function page(data, active, content, script = '') {
  const { branch, commit, dirty, created } = data.info
  const links = PAGES.map(
    (p) => `<a href="${p.file}"${p.key === active ? ' aria-current="page"' : ''}>${p.name}</a>`,
  ).join('')
  const title = PAGES.find((p) => p.key === active).name
  const failed = data.tests.filter((t) => t.status === 'failed').length
  const broken = failed > 0 || data.missing.length > 0
  const pill = failed ? `${failed} failed` : broken ? 'Incomplete' : 'All passed'
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DönerCrime test dashboard, ${title}</title>
<style>${STYLES}</style>
</head>
<body>
<header>
<h1>DönerCrime · Test dashboard</h1>
<span class="meta">${esc(branch)} @ ${esc(commit)}${dirty ? ' with uncommitted changes' : ''} · ${esc(date(created))}</span>
<span class="pill${broken ? ' bad' : ''}">${pill}</span>
<nav aria-label="Pages">${links}</nav>
</header>
<main>
${content}
</main>
<footer>Generated by <code>npm run test:dashboard</code> from the JUnit reports.</footer>
${script ? `<script>${script}</script>` : ''}
</body>
</html>
`
}
