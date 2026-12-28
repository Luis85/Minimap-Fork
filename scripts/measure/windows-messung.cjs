// Wegwerf: misst die Abfrage aus windows-processes.ts in einem echten Electron, mit Dauer und Fehlergrund.
const { app, crashReporter, BrowserWindow } = require('electron')
const { execFile } = require('node:child_process')
const { readFileSync } = require('node:fs')
const { dirname, join } = require('node:path')
const source = readFileSync(join(__dirname, '../../src/main/adapters/electron-updater/windows-processes.ts'), 'utf8')
const inventory = /const inventory = `([\s\S]*?)`/.exec(source)[1]
const shell = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'
function run(name, script, timeout) {
  return new Promise((done) => {
    const begin = Date.now()
    const env = {
      ...process.env,
      UPDATE_INSTALL_FOLDER: dirname(process.execPath),
      UPDATE_PARENT_PID: String(process.pid)
    }
    execFile(
      shell,
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { env, windowsHide: true, encoding: 'utf8', timeout, maxBuffer: 64e6 },
      (error, stdout, stderr) => {
        const seen = {
          name,
          ms: Date.now() - begin,
          code: error?.code,
          killed: error?.killed,
          signal: error?.signal,
          bytes: stdout.length,
          stderr: stderr.slice(0, 600)
        }
        try {
          const data = JSON.parse(stdout)
          seen.files = data.files
          seen.types = [
            ...new Set(
              data.processes.flatMap((p) =>
                Object.entries(p).map(([k, x]) => k + ':' + (x === null ? 'null' : typeof x))
              )
            )
          ]
          seen.own = data.processes
            .filter((p) => /electron/i.test(p.Name))
            .map((p) => ({
              id: p.ProcessId,
              parent: p.ParentProcessId,
              path: p.ExecutablePath ? 'ja' : p.ExecutablePath,
              crashpad: p.CommandLine ? /crashpad-handler/.test(p.CommandLine) : p.CommandLine
            }))
        } catch (failure) {
          seen.parse = String(failure).slice(0, 200)
          seen.head = JSON.stringify(stdout.slice(0, 120))
        }
        console.log(JSON.stringify(seen, null, 1))
        done()
      }
    )
  })
}
crashReporter.start({ uploadToServer: false })
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false })
  await window.loadURL('data:text/html,x')
  console.log(
    'pid',
    process.pid,
    'metrics',
    app
      .getAppMetrics()
      .map((m) => m.pid + ' ' + m.type)
      .join(', ')
  )
  await run('wie in der App', inventory, 5000)
  await run('ohne Frist', inventory, 60000)
  await Promise.all([run('zwei zugleich A', inventory, 60000), run('zwei zugleich B', inventory, 60000)])
  let measured = false
  app.on('will-quit', (event) => {
    if (measured) return
    event.preventDefault()
    measured = true
    void run('in will-quit', inventory, 60000).then(() => app.exit(0))
  })
  app.quit()
})
