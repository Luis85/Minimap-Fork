/** Nur der Windows-Realtest. Er ersetzt den Download und die Übergabe an den Installer.
 * Der Empfänger für die Abmeldung und der Wartehinweis gehören zur echten App. */
import { app, BaseWindow, BrowserWindow } from 'electron'
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { AppParts } from '../../../src/main/app/app-parts'

const query = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class Probe {
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)]
  static extern IntPtr FindWindowEx(IntPtr parent, IntPtr prev, string cls, string name);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)]
  static extern IntPtr SendMessageTimeout(IntPtr h, uint msg, IntPtr w, IntPtr l, uint flags, uint ms, out IntPtr result);

  static bool Own(IntPtr h, uint pid) {
    uint owner;
    return GetWindowThreadProcessId(h, out owner) != 0 && owner == pid;
  }

  public static bool Waiting(uint pid) {
    IntPtr h = IntPtr.Zero;
    while ((h = FindWindowEx(IntPtr.Zero, h, "#32770", null)) != IntPtr.Zero)
      if (Own(h, pid) && IsWindowVisible(h)) return true;
    return false;
  }

  public static void Query(IntPtr h, uint pid) {
    // Ausschließlich das unsichtbare Testfenster. Kein Broadcast, keine Abmeldung.
    if (h == IntPtr.Zero || h.ToInt64() == 65535 || !Own(h, pid) || IsWindowVisible(h))
      throw new Exception("receiver");
    IntPtr result;
    if (SendMessageTimeout(h, 0x0011, IntPtr.Zero, new IntPtr(-2147483648), 2, 3000, out result) == IntPtr.Zero)
      throw new Exception("WM_QUERYENDSESSION");
  }
}
'@
$owner = [uint32]$env:TEST_OWNER
for ($n = 0; $n -lt 70; $n++) {
  if ([Probe]::Waiting($owner)) {
    [Probe]::Query([IntPtr]::new([long]$env:TEST_RECEIVER), $owner)
    exit 0
  }
  Start-Sleep -Milliseconds 100
}
exit 1
`

async function queryOwnReceiver() {
  const windows = BaseWindow.getAllWindows()
  const receiver = windows[0]
  if (!receiver || windows.length !== 1 || receiver.isVisible() || BrowserWindow.getAllWindows().length)
    throw new Error('Kein eindeutiger unsichtbarer Empfänger')
  const handle = receiver.getNativeWindowHandle().readBigUInt64LE()
  let received = false
  receiver.once('query-session-end', () => {
    received = true
  })
  const shell = join(
    process.env['SystemRoot'] || 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe'
  )
  await promisify(execFile)(shell, ['-NoProfile', '-NonInteractive', '-Command', query], {
    env: { ...process.env, TEST_OWNER: String(process.pid), TEST_RECEIVER: String(handle) },
    windowsHide: true,
    timeout: 15_000
  })
  return received
}

export function logoffProbe(parts: AppParts): Pick<AppParts, 'updater' | 'updateWait'> {
  if (process.platform !== 'win32' || !process.argv.includes('--measure-update-logoff')) return {}
  let waiting: Promise<void> | undefined
  let queried = false
  let stopped = false
  let closed = false
  const report = () =>
    writeFileSync(join(app.getPath('userData'), 'update-logoff.json'), JSON.stringify({ queried, stopped, closed }))

  // Das letzte app.quit darf dem nativen Dialog nicht zuvorkommen. Der Test schließt ihn nie selbst.
  app.on('will-quit', (event) => {
    if (!waiting) return
    event.preventDefault()
    const done = waiting
    waiting = undefined
    void done.then(() => {
      report()
      setImmediate(() => app.quit())
    })
  })

  return {
    updateWait(message, signal) {
      waiting = parts.updateWait!(message, signal).then(
        () => {
          closed = signal.aborted
        },
        () => {}
      )
      return waiting
    },
    updater: () => ({
      check: async () => ({
        value: { version: '0.2.0', date: '2026-12-28', notes: '', url: 'https://example.org/', mode: 'download' }
      }),
      download: async () => ({ value: true }),
      windowsProcesses: async () => [],
      async install(_restart, cancelled) {
        if (cancelled()) return { reason: 'unknown' }
        queried = await queryOwnReceiver().catch(() => false)
        stopped = cancelled()
        report()
        return { reason: 'unknown' }
      }
    })
  }
}
