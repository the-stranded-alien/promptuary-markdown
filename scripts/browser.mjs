// Every browser check on the production build, side by side, each in its own Chrome.
import { spawn } from 'node:child_process'

const BASE_URL = 'http://127.0.0.1:4178'
const server = spawn('node_modules/.bin/vite', ['preview', '--host', '127.0.0.1', '--port', '4178', '--strictPort'], { stdio: ['ignore', 'ignore', 'inherit'] })
process.on('exit', () => server.kill('SIGTERM'))
for (let i = 0; ; i += 1) {
  try { if ((await fetch(BASE_URL)).ok) break } catch { /* starting */ }
  if (i > 100) throw new Error('The preview server did not start on port 4178')
  await new Promise(resolve => setTimeout(resolve, 150))
}

const jobs = [['walkthrough', 'browser-smoke.mjs', {}], ...['themes', 'dialogs', 'exports'].map(part => [part, 'browser-checks.mjs', { PART: part }])]
const run = ([name, file, env]) => new Promise(resolve => {
  let out = ''
  const started = Date.now()
  const child = spawn('node', [`scripts/${file}`], { env: { BASE_URL, ...process.env, ...env } })
  child.stdout.on('data', data => { out += data })
  child.stderr.on('data', data => { out += data })
  child.on('close', code => {
    console.log(`\n${code ? '✘' : '✔'} ${name} (${Math.round((Date.now() - started) / 1000)}s)\n${out.trim()}`)
    // On GitHub the reason also goes on the run's page, which can be read without the log.
    if (code && process.env.GITHUB_ACTIONS) console.log(`::error title=${name}::${out.trim().split('\n').filter(line => /✘|fail|error/i.test(line)).slice(0, 12).join('\n').slice(0, 3000).replace(/%/g, '%25').replace(/\n/g, '%0A')}`)
    resolve(code ? 1 : 0)
  })
})
const failed = (await Promise.all(jobs.map(run))).reduce((sum, code) => sum + code, 0)
console.log(failed ? `\n${failed} check(s) failed` : '\nALL CHECKS PASSED')
process.exitCode = failed ? 1 : 0
server.kill('SIGTERM')
