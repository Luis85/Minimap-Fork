/** Liest lokale Exporte und ältere Rohstände. Nur freigegebene Zahlen verlassen den Import. */
import { deliveryMetrics } from '../../src/shared/agent-inbox/delivery-metrics.ts'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export function operations(data, fallback = new Date().toISOString()) {
  const integer = (v) => Number.isSafeInteger(v) && v >= 0
  const time = (v) => integer(v) && v <= 8640000000000000
  const keys = ['queued', 'awaiting_approval', 'running', 'completed', 'failed', 'uncertain', 'blocked', 'canceled']
  const invalid = () => {
    throw Error('Ungültiger Zustellungsstand')
  }
  if (!integer(data?.revision) || data.journalAvailable === false) invalid()
  const capturedAt = data.capturedAt ?? (data.format ? null : fallback)
  if (typeof capturedAt !== 'string' || new Date(capturedAt).toISOString() !== capturedAt) invalid()
  if (data.format !== undefined) {
    const { revision, total, started, retried, stuck, timed, median, p95 } = data
    const counts = Object.fromEntries(keys.map((k) => [k, data.counts?.[k]]))
    if (
      data.format !== 'minimap-delivery/1' ||
      ![total, started, retried, stuck, timed, ...Object.values(counts)].every(integer) ||
      Object.values(counts).reduce((a, b) => a + b, 0) !== total ||
      started > total ||
      retried > started ||
      stuck > total ||
      timed > counts.completed ||
      (timed === 0 ? median !== null || p95 !== null : !time(median) || !time(p95) || median > p95)
    )
      invalid()
    return {
      format: 'minimap-delivery/1',
      capturedAt,
      revision,
      total,
      counts,
      started,
      retried,
      stuck,
      timed,
      median,
      p95
    }
  }
  if (!Array.isArray(data.deliveries)) invalid()
  const seen = new Set()
  for (const row of data.deliveries) {
    if (
      !row ||
      typeof row.id !== 'string' ||
      !row.id ||
      seen.has(row.id) ||
      !keys.includes(row.status) ||
      !integer(row.attempt) ||
      !time(row.updatedAt) ||
      (row.startedAt !== undefined && !time(row.startedAt)) ||
      (row.stuck !== undefined && typeof row.stuck !== 'boolean')
    )
      invalid()
    seen.add(row.id)
  }
  return deliveryMetrics({ ...data, journalAvailable: true }, capturedAt)
}

export function mergeMeasurements(samples) {
  const byTime = new Map()
  for (const sample of samples) {
    if (!sample) continue
    const old = byTime.get(sample.capturedAt)
    if (old && JSON.stringify(old) !== JSON.stringify(sample)) throw Error('Widersprüchliche Messungen zur selben Zeit')
    byTime.set(sample.capturedAt, sample)
  }
  return [...byTime.values()].sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
}

export function loadMeasurements(directory, explicit, created) {
  const samples = []
  if (existsSync(directory))
    for (const file of readdirSync(directory).sort()) {
      if (!/^Minimap-Delivery-.*\.json$/i.test(file)) continue
      try {
        const raw = JSON.parse(readFileSync(join(directory, file), 'utf8'))
        if (raw?.format !== 'minimap-delivery/1') throw Error()
        samples.push(operations(raw))
      } catch {
        console.warn('Ungültige Zustellungsmessung übersprungen:', file)
      }
    }
  if (explicit) samples.push(operations(JSON.parse(readFileSync(explicit, 'utf8')), created))
  return mergeMeasurements(samples)
}
