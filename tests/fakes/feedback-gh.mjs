/** Ersatz für gh im Prozesstest. Hält nur die Testanfrage und das Ergebnis der Umgebungsprüfung fest. */
import { appendFileSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { text } from 'node:stream/consumers'

const [trace, file, ...args] = process.argv.slice(2)
const { stdout, stdoutBase64, stderr, code, hang, headers, expand } = JSON.parse(readFileSync(file, 'utf8'))
const isolated =
  realpathSync(process.cwd()) === realpathSync(homedir()) &&
  process.env.GH_PROMPT_DISABLED === '1' &&
  process.env.GH_HOST === 'github.com' &&
  !process.env.GH_TOKEN &&
  !process.env.GITHUB_TOKEN &&
  !process.env.GH_REPO
const input = args.includes('--input') ? await text(process.stdin) : null
appendFileSync(trace, JSON.stringify({ args, input, isolated }) + '\n')
if (hang) {
  appendFileSync(trace + '.ready', '1')
  setTimeout(() => process.exit(1), 30000)
}
if (args.includes('--include')) {
  const fields = headers ?? ['Date: Tue, 29 Dec 2026 05:10:15 GMT']
  process.stdout.write(['HTTP/2.0 200 OK\nContent-Type: application/json', ...fields, '', ''].join('\r\n'))
}
if (stdoutBase64) process.stdout.write(Buffer.from(stdoutBase64, 'base64'))
else if (stdout) {
  // Große Antworten erst im Kind ausbreiten. So landen sie nur einmal auf der Pipe.
  process.stdout.write(expand ? stdout.replaceAll(expand.symbol, expand.symbol.repeat(expand.count)) : stdout)
}
if (stderr) process.stderr.write(stderr)
process.exitCode = code ?? 0
