import { terminalInput } from '../src/main/adapters/terminal-input'
const scene = process.argv[2]
const say = (text: string) => void process.stdout.write(`${text}\n`)
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
const show = (chunk: unknown) => say(`roh=${JSON.stringify(String(chunk))}`)
process.stdin.on('end', () => say('ENDE'))
setInterval(() => {}, 1000)
void (async () => {
  if (scene === 'R' || scene === 'S') {
    // R: niemand liest, dann roh; S: gleich roh
    process.stdin.setEncoding('utf8')
    if (scene === 'R') { say('bereit'); await wait(2000) }
    process.stdin.setRawMode(true); process.stdin.on('data', show); say('liest')
  } else if (scene === 'Z') {
    process.stdin.setEncoding('utf8'); process.stdin.on('data', show); say('liest')
  } else {
    const input = terminalInput(process.stdin, process.platform as 'win32')
    say('bereit'); await wait(2000)
    say(`discard=${await input.discard(() => say('INT'))}`)
    input.lines({ line: (t) => say(`line=${JSON.stringify(t)}`), end: () => say('END') }); say('liest')
  }
})()
