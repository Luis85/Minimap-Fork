import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { cpus, release, totalmem } from 'node:os'
import { join } from 'node:path'
import { isRecord } from '@src/shared/util/as-object'

type Call = (name: string, args: Record<string, unknown>) => Promise<unknown>
type Sample = { ms: number; status: string }

function markdown(fields: object, body = '') {
  return '---\n' + JSON.stringify({ schema_version: 2, ...fields }) + '\n---\n' + body + '\n'
}

async function seed(root: string) {
  const created_at = '2026-12-12T10:00:00Z'
  const from = 'human:owner'
  const recipient = 'agent:builder'
  const ids = Array.from({ length: 100 }, () => randomUUID())
  await Promise.all(
    Array.from({ length: 8 }, async (_, worker) => {
      for (let i = worker; i < ids.length; i += 8) {
        const thread_id = ids[i]!
        const folder = join(root, '.minimap', 'chats', thread_id)
        await mkdir(folder, { recursive: true })
        await writeFile(
          join(folder, 'thread.md'),
          markdown({
            id: thread_id,
            title: 'Messung ' + i,
            created_at,
            created_by: from,
            participants: [from, recipient, 'agent:reviewer'],
            mode: 'addressed',
            lifecycle: 'open'
          })
        )
        for (let j = 0; j < 100; j++) {
          const id = randomUUID()
          const fields = {
            id,
            thread_id,
            created_at,
            from,
            to: [recipient],
            kind: 'message',
            correlation_id: id,
            expects_response: false
          }
          await writeFile(join(folder, id + '.md'), markdown(fields, 'Beispiel ' + j))
        }
      }
    })
  )
  return ids[0]
}

async function sample(call: Call, name: string, args: Record<string, unknown>): Promise<Sample> {
  const start = performance.now()
  let status = 'abgebrochen'
  try {
    const result = await call(name, args)
    if (isRecord(result)) status = 'value' in result ? 'ok' : String(result['reason'])
  } catch {
    /* Abbrüche mit der verbrauchten Zeit im Messprotokoll behalten. */
  }
  return { status, ms: Math.round((performance.now() - start) * 100) / 100 }
}

function p95(samples: Sample[]) {
  if (samples.length !== 20 || samples.some((item) => item.status !== 'ok')) return null
  const sorted = samples.map((item) => item.ms).sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.95) - 1]
}

/** Nur bei explizitem Messpfad. Die Verbindung und die Freigabe bestehen bereits. */
export async function measureInbox(root: string, output: string, call: Call) {
  const thread_id = await seed(root)
  const discover = () => sample(call, 'list_agents', { capability: 'review' })
  const publish = () =>
    sample(call, 'send_message', {
      thread_id,
      body: 'Messung',
      kind: 'message',
      to: ['agent:reviewer'],
      idempotency_key: randomUUID(),
      expects_response: false
    })
  const cold = { discovery: await discover(), publication: await publish() }
  const discovery: Sample[] = [],
    publication: Sample[] = []
  for (let i = 0; i < 20; i++) {
    discovery.push(await discover())
    publication.push(await publish())
    await writeFile(
      output,
      JSON.stringify(
        {
          node: process.version,
          system: release(),
          cpu: cpus()[0]?.model,
          ram: totalmem(),
          threads: 100,
          initialMessages: 10000,
          cold,
          discovery,
          publication,
          p95: { discovery: p95(discovery), publication: p95(publication) }
        },
        null,
        2
      ) + '\n'
    )
  }
}
