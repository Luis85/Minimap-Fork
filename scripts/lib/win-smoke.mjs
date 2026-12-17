import { basename } from 'node:path'

/**
 * Vor dem Start nimmt der Testläufer sich selbst in einen neuen Windows-Job
 * auf (ADR 0018). So gehören auch die ersten Kinder der App dazu. Das letzte
 * Handle schließt beim Ende des Läufers: KILL_ON_JOB_CLOSE trifft nur aktuelle
 * Mitglieder. Die PIDs einer Momentaufnahme dienen allein der Fehlermeldung.
 */
export function windowsSmokeJob(addon) {
  const result = addon.contain(process.pid)
  if ('error' in result) throw new Error(`Kein Job-Objekt für den Pakettest (Windows-Fehler ${result.error}).`)
  return () => {
    const members = addon.processes(result.job)
    if (!members) throw new Error('Die Prozesse des Pakettests lassen sich nicht ermitteln.')
    return members
      .filter(({ pid }) => pid !== process.pid)
      .map(({ pid, name }) => ({ pid, name: basename(name) || 'unbekannt' }))
  }
}
