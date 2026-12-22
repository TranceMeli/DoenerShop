// Builds the test dashboard from the results of the last `npm run test:report`: four self contained
// HTML pages and a short Markdown version in ../test-report/. With --record the run is added to the history (done by test:report).
//   npm run test:dashboard
import { appendFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { collect } from './dashboard/data.mjs'
import { PAGES } from './dashboard/layout.mjs'
import { markdown } from './dashboard/markdown.mjs'
import { renderers } from './dashboard/pages.mjs'

const data = collect({ record: process.argv.includes('--record') })
for (const page of PAGES) {
  writeFileSync(join(data.outDir, page.file), renderers[page.key](data))
}
const summary = markdown(data)
writeFileSync(join(data.outDir, 'test-dashboard.md'), summary)
// GitHub shows this file on the summary page of the run
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
console.log(`Dashboard: ${join(data.outDir, PAGES[0].file)}`)
