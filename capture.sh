#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact page URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"

run_timed() {
  /usr/bin/time -p "$@"
}
run_timed mkdir -p "$CAPTURE_DIR"

run_timed node --input-type=commonjs <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')

const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright')
const requireFromRuntime = createRequire(path.join(runtime, 'package.json'))
let chromium, config
try {
  ;({ chromium } = requireFromRuntime('playwright'))
  config = JSON.parse(fs.readFileSync(path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
} catch (error) {
  console.error(`Browser automation is unavailable: ${error.message}`)
  process.exit(75)
}
if (process.platform === 'linux' && !process.env.DISPLAY) {
  try { process.env.DISPLAY = ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim() }
  catch (error) { console.error(`Browser display is unavailable: ${error.message}`); process.exit(75) }
}

const url = process.env.CAPTURE_URL
const output = path.resolve(process.env.CAPTURE_DIR)
try { new URL(url) } catch { console.error(`Invalid CAPTURE_URL: ${url}`); process.exit(1) }
let browser
let exitCode = 0
const isTransient = error => error?.name === 'TimeoutError' || /net::ERR_|Navigation timeout|browser has been closed|Target closed|disconnected/i.test(error?.message || '')

;(async () => {
  try {
    try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }) }
    catch (error) { error.exitCode = 75; throw error }
    for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
      let page
      try { page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }) }
      catch (error) { error.exitCode = 75; throw error }
      page.setDefaultTimeout(30000)
      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))
      let response
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
      } catch (error) {
        if (isTransient(error)) { error.exitCode = 75; throw error }
        throw error
      }
      if (!response) { const error = new Error(`No document response for ${url}`); error.exitCode = 75; throw error }
      if (!response.ok()) {
        const error = new Error(`HTTP ${response.status()} loading ${url}`)
        error.exitCode = [408, 429, 500, 502, 503, 504].includes(response.status()) ? 75 : 1
        throw error
      }
      await page.locator('body').waitFor({ state: 'visible' })
      await page.waitForFunction(() => document.readyState === 'complete' && document.fonts.status === 'loaded', undefined, { timeout: 15000 })
      await page.waitForFunction(() => {
        const body = document.body
        if (!body || body.getBoundingClientRect().width === 0 || body.getBoundingClientRect().height === 0) return false
        return [...body.querySelectorAll('*')].some(element => {
          const box = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
        })
      }, undefined, { timeout: 15000 })
      await page.waitForTimeout(700)
      if (pageErrors.length) throw new Error(`Page rendering errors: ${pageErrors.join('; ')}`)
      await page.screenshot({ path: path.join(output, `final-${name}.png`), fullPage: false, timeout: 30000 })
      await page.close()
      console.log(`Saved ${path.join(output, `final-${name}.png`)} (${width}x${height})`)
    }
  } catch (error) {
    console.error(error)
    exitCode = error.exitCode || (isTransient(error) ? 75 : 1)
  } finally {
    try { await browser?.close() }
    catch (error) { console.error(`Could not close the capture browser: ${error.message}`); exitCode ||= 75 }
    process.exitCode = exitCode
  }
})()
NODE
