import { isRecord } from '../../../shared/util/as-object'

// Die Textansicht ist ein Auszug für reine Textclients. Nur Protokollfelder
// übernehmen und Nutztext als Inline-Code behandeln, nie als Link oder HTML.
const fields = [
  'thread_id',
  'message_id',
  'action_id',
  'claim_id',
  'delivery_id',
  'execution_id',
  'result_id',
  'version',
  'registration_required',
  'actor',
  'environment',
  'dispatcher',
  'rights',
  'capabilities',
  'kinds',
  'address',
  'name',
  'activation',
  'availability',
  'recipient',
  'state',
  'lifecycle',
  'mode',
  'from',
  'to',
  'kind',
  'published',
  'reply_to',
  'expects_response',
  'expires_at',
  'reason',
  'title',
  'body',
  'note'
]
function excerpt(value: unknown): string {
  if (Array.isArray(value))
    return value
      .slice(0, 12)
      .filter((entry: unknown) => typeof entry === 'string')
      .join(', ')
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  return typeof value === 'string' ? value : ''
}

function line(key: string, value: unknown) {
  const text = excerpt(value).slice(0, 321).replace(/\s+/g, ' ').replaceAll('`', 'ʼ').trim()
  if (!text) return ''
  const short = text.length > 320 ? text.slice(0, 320) + '…' : text
  return key + ' ' + '`' + short + '`'
}

function describe(item: Record<string, unknown>) {
  return fields
    .map((key) => line(key, item[key]))
    .filter(Boolean)
    .join(' · ')
}

function appendRows(lines: string[], rows: unknown) {
  if (!Array.isArray(rows)) return
  lines.push('**' + rows.length + '**')
  for (const entry of rows) {
    if (!isRecord(entry)) continue
    const row = describe(entry)
    if (!row) continue
    if (lines.join('\n').length + row.length + 4 > 4096) {
      lines.push('…')
      break
    }
    lines.push('- ' + row)
  }
}

export function inboxSummary(value: unknown): string {
  if (!isRecord(value)) return 'OK'
  const lines = [line('next_cursor', value['next_cursor']), describe(value)].filter(Boolean)
  appendRows(lines, value['items'])
  appendRows(lines, value['deliveries'])
  return lines.join('\n').slice(0, 4096) || 'OK'
}
