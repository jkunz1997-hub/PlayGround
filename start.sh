#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }
export PORT

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed test -d "$PROJECT_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ ! -d "$PROJECT_DIR/node_modules" ]]; then
    if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
      run_timed npm ci --no-audit --no-fund
    else
      run_timed npm install --no-audit --no-fund
    fi
  fi
  if run_timed node -e 'const p=require(process.argv[1]); process.exit(p.scripts?.build ? 0 : 1)' "$PROJECT_DIR/package.json"; then
    run_timed npm run build
  fi
fi

STATIC_DIR="$PROJECT_DIR"
if [[ -f "$PROJECT_DIR/package.json" && -d "$PROJECT_DIR/dist" && -f "$PROJECT_DIR/dist/index.html" ]]; then
  STATIC_DIR="$PROJECT_DIR/dist"
elif [[ ! -f "$PROJECT_DIR/index.html" ]]; then
  echo "No static app entry point found. Add index.html or a package build that produces dist/index.html inside $PROJECT_DIR." >&2
  exit 1
fi

run_timed mkdir -p /home/runner/work/_temp/omgithub-web
run_timed node - "$PROJECT_DIR" "$STATIC_DIR" /home/runner/work/_temp/omgithub-web/deployment-output.json <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory, output] = process.argv.slice(2)
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ project: path.resolve(project), directory: path.resolve(directory) }))
NODE

run_timed node - "$STATIC_DIR" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const root = path.resolve(process.argv[2])
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2' }
const server = http.createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400).end('Bad request'); return }
  let file = path.resolve(root, '.' + pathname)
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('Forbidden'); return }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
    const body = fs.readFileSync(file)
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' })
    res.end(body)
  } catch {
    if (!path.extname(pathname)) {
      try { res.writeHead(200, { 'Content-Type':types['.html'], 'Cache-Control':'no-cache' }); res.end(fs.readFileSync(path.join(root, 'index.html'))); return } catch {}
    }
    res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' }).end('Not found')
  }
})
server.listen(Number(process.env.PORT), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT}`))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
NODE
