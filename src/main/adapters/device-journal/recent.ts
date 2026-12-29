import { DEVICE_HISTORY_LIMIT, type DeviceAction } from '../../../shared/agent-api/devices'

type Row = DeviceAction & { device: string }

/** Weder aus einer späteren Dateifassung noch aus der Kopplung selbst kommen weitere Felder ins Fenster. */
function shown({ at, operation, result, session, count, multipleSessions }: Row): DeviceAction {
  return {
    at,
    operation,
    result,
    session,
    ...(count !== undefined && { count }),
    ...(multipleSessions && { multipleSessions })
  }
}
function newest(rows: DeviceAction[]) {
  return rows.sort((a, b) => b.at - a.at).slice(0, DEVICE_HISTORY_LIMIT)
}
export function recentActions() {
  const saved = new Map<string, DeviceAction[]>()
  return {
    add(row: Row) {
      const current = saved.get(row.device) ?? []
      current.unshift(shown(row))
      saved.set(row.device, newest(current))
    },
    clear: () => saved.clear(),
    forDevice(id: string, pending: Row[]) {
      return newest([...pending.map(shown), ...(saved.get(id) ?? [])]).map((action) => ({ ...action }))
    }
  }
}
