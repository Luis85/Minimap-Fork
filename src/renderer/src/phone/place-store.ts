/**
 * Was ein Neuladen übersteht: der Weg durch die Ansichten und nicht abgeschickte Texte. Im `sessionStorage`, also nur
 * für diesen Tab; mit dem Zugang verschwindet es.
 */
import * as v from 'valibot'
import { MESSAGE_LIMIT, remoteRow } from '../../../shared/remote'
import { remoteInboxRow } from '../../../shared/remote/inbox'
import { remoteMention } from '../../../shared/remote/mentions'
import { remotePageRow } from '../../../shared/remote/page-row'
import { remotePull } from '../../../shared/remote/pulls'
import { linkRef } from '../../../shared/sessions/chat-links'
import { keptChoice } from './start-store'
import { menuSteps, pullTabs, tabs } from './route'

const drafts = v.array(v.tuple([v.string(), v.pipe(v.string(), v.maxLength(MESSAGE_LIMIT))]))
const held = v.object({
  scope: v.string(),
  list: v.pipe(v.array(v.object({ ...remoteMention.entries, gone: v.optional(v.literal(true)) })), v.readonly())
})
const place = v.object({
  // Ein Weg aus einer älteren Fassung der Seite nimmt die Texte nicht mit.
  routes: v.fallback(
    v.array(
      v.object({
        tab: v.picklist(tabs),
        session: v.exactOptional(remoteRow),
        aside: v.exactOptional(v.literal(true)),
        form: v.exactOptional(v.literal(true)),
        idea: v.exactOptional(v.literal(true)),
        from: v.exactOptional(v.object({ projectId: v.string() })),
        draft: v.exactOptional(v.literal(true)),
        map: v.exactOptional(v.literal(true)),
        about: v.exactOptional(v.literal(true)),
        menu: v.exactOptional(v.picklist(menuSteps)),
        feature: v.exactOptional(v.object({ project: v.string(), id: v.string() })),
        pull: v.exactOptional(remotePull),
        part: v.exactOptional(v.picklist(pullTabs)),
        unfolded: v.exactOptional(v.literal(true)),
        inbox: v.exactOptional(remoteInboxRow),
        agents: v.exactOptional(v.literal(true)),
        agent: v.exactOptional(v.object({ project: v.string(), id: v.exactOptional(v.string()) })),
        checks: v.exactOptional(v.literal(true)),
        check: v.exactOptional(v.object({ project: v.string(), name: v.string() })),
        approving: v.exactOptional(v.literal(true)),
        pages: v.exactOptional(v.literal(true)),
        page: v.exactOptional(remotePageRow),
        pageFrom: v.exactOptional(v.string()),
        spot: v.exactOptional(v.string()),
        ticket: v.exactOptional(v.string()),
        link: v.exactOptional(v.object(linkRef)),
        picture: v.exactOptional(v.object({ turn: v.string(), index: v.number(), count: v.number() }))
      })
    ),
    []
  ),
  /** Je Session und je Formular. */
  drafts,
  orders: drafts,
  /** Was in den Formularen gewählt ist. */
  choices: v.fallback(v.array(v.tuple([v.string(), keptChoice])), []),
  /** Einträge aus Minimap je Eingabefeld (246); ältere Fassungen der Seite kannten sie nicht. */
  mentions: v.fallback(v.array(v.tuple([v.string(), held])), [])
})
type Place = v.InferOutput<typeof place>

const KEY = 'minimap-place'
const nothing = (): Place => ({ routes: [], drafts: [], orders: [], choices: [], mentions: [] })

export function storedPlace(): Place {
  try {
    const read = v.safeParse(place, JSON.parse(sessionStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : nothing()
  } catch {
    return nothing()
  }
}

export function storePlace(value: Place): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Behält der Browser nichts, beginnt die Seite nach dem Neuladen von vorn.
  }
}

export function forgetPlace(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Ohne Speicher gibt es auch nichts zu vergessen.
  }
}
