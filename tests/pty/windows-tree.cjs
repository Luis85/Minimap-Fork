// Der Treiber gibt „start“ erst frei, wenn der Helfer die Wurzel im Job sieht.
// Beim Aufräumen gibt der Treiber „stop“ vor. Auch bei einem Abbruch
// leben die Testprozesse höchstens 30 Sekunden, kein Aufräumen nach PID.
const { spawn } = require('node:child_process')
const { existsSync, writeFileSync, readFileSync } = require('node:fs')
const { join } = require('node:path')

const dir = process.cwd()
const file = (name) => join(dir, name)
const [role, kind, root] = process.argv.slice(2)
function wait() {
  setInterval(() => {
    if (!existsSync(dir) || existsSync(file('stop'))) process.exit()
  }, 100)
  setTimeout(() => process.exit(1), 30_000)
}

function start(next, detached) {
  const child = spawn(process.execPath, [__filename, next, kind], { detached, stdio: 'ignore', windowsHide: true })
  if (next === 'child') child.once('spawn', () => writeFileSync(file('pid'), String(child.pid)))
  child.unref()
  return child
}

function launch() {
  if (kind === 'orphan') {
    // Erst wenn der Zwischenprozess beendet ist, ist das Enkelkind verwaist.
    start('parent', false).once('exit', () => writeFileSync(file('orphan'), ''))
  } else if (kind === 'detached') start('parent', false)
  else start('child', kind === 'own-group')
}

function childPid() {
  if (kind === 'orphan' && !existsSync(file('orphan'))) return
  if (existsSync(file('pid'))) return readFileSync(file('pid'), 'utf8')
}

if (role === 'child') {
  wait()
} else if (role === 'parent') {
  start('child', true)
  if (kind === 'detached') wait()
} else {
  if (root === 'stubborn') process.on('SIGHUP', () => {})
  wait()
  console.log('root')
  const polling = setInterval(() => {
    if (!existsSync(file('start'))) return
    clearInterval(polling)
    launch()
    const ready = setInterval(() => {
      const pid = childPid()
      if (!pid) return
      clearInterval(ready)
      console.log('child ' + pid)
      const listed = setInterval(() => {
        if (!existsSync(file('listed'))) return
        clearInterval(listed)
        console.log('survivor ' + pid)
      }, 10)
    }, 10)
  }, 10)
}
