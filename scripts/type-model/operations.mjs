/** Aggregiert den sichtbaren DeliverySnapshot lokal ohne Texte, Empfänger oder Kennungen. */
export function operations(data) {
  const counts = {
    queued: 0,
    awaiting_approval: 0,
    running: 0,
    completed: 0,
    failed: 0,
    uncertain: 0,
    blocked: 0,
    canceled: 0
  }
  const rows = data?.deliveries
  if (!Array.isArray(rows) || !Number.isSafeInteger(data.revision) || data.revision < 0)
    throw Error('DeliverySnapshot mit revision und deliveries erwartet.')
  const seen = new Set(),
    durations = []
  let started = 0,
    retried = 0,
    stuck = 0
  const time = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 8640000000000000
  for (const row of rows) {
    if (
      !row ||
      typeof row.id !== 'string' ||
      !row.id ||
      seen.has(row.id) ||
      typeof row.status !== 'string' ||
      !Object.hasOwn(counts, row.status) ||
      !Number.isSafeInteger(row.attempt) ||
      row.attempt < 0 ||
      !time(row.updatedAt) ||
      (row.startedAt !== undefined && !time(row.startedAt)) ||
      (row.stuck !== undefined && typeof row.stuck !== 'boolean')
    )
      throw Error('Ungültige oder doppelte Zustellung.')
    seen.add(row.id)
    counts[row.status]++
    if (row.attempt > 0) started++
    if (row.attempt > 1) retried++
    if (row.stuck) stuck++
    if (row.status === 'completed' && row.startedAt != null && row.updatedAt >= row.startedAt)
      durations.push(row.updatedAt - row.startedAt)
  }
  durations.sort((a, b) => a - b)
  const percentile = (q) => durations[Math.ceil(durations.length * q) - 1] ?? null
  return {
    revision: data.revision,
    total: rows.length,
    counts,
    started,
    retried,
    stuck,
    timed: durations.length,
    median: percentile(0.5),
    p95: percentile(0.95)
  }
}
