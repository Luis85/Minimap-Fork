/**
 * Bilder, die der Nutzer mitschickte, aus dem Protokoll der CLI (`projects/<Ordner>/<Session>.jsonl`, remote-control/227).
 * Die Zeile einer Nachricht enthält, was `claudeMessage` schickte: je Verweis einen Textblock, danach das Bild, am Ende den
 * Text. Der Pfad entsteht allein aus der Kennung der Session; ein Name von außen öffnet nichts.
 */
import { createReadStream } from 'node:fs'
import { lstat, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import * as v from 'valibot'
import { imageNameOf } from '../../../shared/sessions/native-context'
import type { SentImage, SentImageQuery } from '../../ports/native-agent-provider'

const imageBlock = v.object({
  type: v.literal('image'),
  source: v.object({ type: v.literal('base64'), media_type: v.string(), data: v.string() })
})
const textBlock = v.object({ type: v.literal('text'), text: v.string() })
const line = v.object({
  type: v.literal('user'),
  message: v.object({ content: v.array(v.unknown()) })
})
const reference = v.looseObject({ kind: v.string() })

interface Message {
  prompt: string
  names: string[]
  images: SentImage[]
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Der Name des Bilds, das auf diesen Block folgt. */
function nameIn(block: unknown): string | undefined {
  const text = v.safeParse(textBlock, block)
  const ref = text.success ? v.safeParse(reference, parsed(text.output.text)) : undefined
  return ref?.success ? imageNameOf(ref.output) : undefined
}

function messageOf(text: string): Message | undefined {
  // Die meisten Zeilen tragen kein Bild; sie zu zerlegen, dauerte bei langen Chats zu lange.
  if (!text.includes('"image"')) return undefined
  const read = v.safeParse(line, parsed(text))
  if (!read.success) return undefined
  const { content } = read.output.message
  const last = v.safeParse(textBlock, content.at(-1))
  if (!last.success) return undefined
  const names: string[] = []
  const images: SentImage[] = []
  content.forEach((block, at) => {
    const image = v.safeParse(imageBlock, block)
    const name = image.success ? nameIn(content[at - 1]) : undefined
    if (!image.success || name === undefined) return
    names.push(name)
    images.push({ type: image.output.source.media_type, data: image.output.source.data })
  })
  return images.length ? { prompt: last.output.text, names, images } : undefined
}

async function transcriptOf(claudeDir: string, sessionId: string): Promise<string | undefined> {
  const projects = join(claudeDir, 'projects')
  const folders = await readdir(projects, { withFileTypes: true })
  const paths = folders
    .filter((each) => each.isDirectory())
    .map(({ name }) => join(projects, name, `${sessionId}.jsonl`))
  const found = await Promise.all(
    paths.map((path) =>
      lstat(path).then(
        (stats) => stats.isFile(),
        () => false
      )
    )
  )
  const files = paths.filter((_path, at) => found[at])
  return files.length === 1 ? files[0] : undefined
}

/**
 * Das gesuchte Bild. Stehen im Protokoll mehr gleiche Nachrichten als im Verlauf, fehlen diesem die ältesten: Dann zählt es
 * vom Ende. Stehen dort weniger, ist nicht zu sagen, welche fehlt, und es gibt keines.
 */
export async function sentImage(claudeDir: string, query: SentImageQuery): Promise<SentImage | undefined> {
  const { sessionId, prompt, names, nth, same, index } = query
  try {
    const file = await transcriptOf(claudeDir, sessionId)
    if (file === undefined) return undefined
    const wanted = JSON.stringify(names)
    const found: (SentImage | undefined)[] = []
    for await (const text of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
      const message = messageOf(text)
      if (message?.prompt === prompt && JSON.stringify(message.names) === wanted) found.push(message.images[index])
    }
    return found.length < same ? undefined : found[found.length - same + nth]
  } catch {
    return undefined
  }
}
