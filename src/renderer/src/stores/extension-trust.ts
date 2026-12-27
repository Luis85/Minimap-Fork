/**
 * Die Vertrauensfrage im Fenster (erweiterungen/11, 97, Q7, E227), je Ort eine: für den Ordner, dessen Erweiterungen
 * unter `.minimap/extensions/` nicht vertraut sind, und für die Nutzerdaten, deren Vertrauen im ganzen Profil gilt.
 * Beide kommen beim Öffnen eines Ordners (`openFolder`), nacheinander, die der Nutzerdaten zuerst. Die Startseite fragt
 * nicht: Bis ein Ordner öffnet, läuft nichts Unvertrautes.
 *
 * Gefragt wird nach dem Inhalt: Nach „Nicht starten“ fragt dasselbe nicht wieder von selbst, nach einer Änderung schon,
 * je Erweiterung mit „neu“ oder „geändert“. Für den Ordner merkt sich das dieses Fenster; für die Nutzerdaten der
 * Hauptprozess bis zum Ende der App (`claimUserQuestion`), damit nicht jedes Fenster dasselbe fragt. Der Knopf
 * „Vertrauen…“ der Liste fragt jederzeit (`ask`).
 *
 * „Vertrauen und starten“ vertraut genau den Hashes, nach denen gefragt wurde; was sich seitdem änderte, fragt erneut.
 * Danach liest die Liste neu (Store `user-extensions`); was startet, folgt daraus. Vertraute ein anderes Fenster den
 * Nutzerdaten, liest dieses ebenso neu (`follow`).
 *
 * Zurücknehmen (`revoke`, erweiterungen/96): Erst fragen die Bereiche, etwa nach Zeichnungen auf Seiten (Store
 * `window-reload`), dann fragt der Hauptprozess nach dem übrigen Ungespeicherten, speichert und lädt das Fenster neu,
 * bei den Nutzerdaten jedes (erweiterungen/97); erst damit endet geladener Code. Die Liste liest hier darum nicht neu:
 * Sie zeigt „nicht vertraut“ erst im neu geladenen Fenster. Dieses fragt nicht gleich wieder (`justRevoked`,
 * `claimUserQuestion`, E297), als hätte der Nutzer „Nicht starten“ gewählt. Nach einem Abbruch bleibt alles, wie es war.
 */
import { defineStore } from 'pinia'
import type { ExtensionPlace } from '../../../shared/extension-api/discover'
import type { Language } from '../../../shared/i18n'
import { computed, ref } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { m } from '../composables/use-i18n'
import { reportError } from '../errors/report-error'
import { awaitingTrust, type ExtensionEntry } from '../extensions/extension-view'
import type { LoadedExtension } from '../extensions/user-entries'
import { receiveNotice } from '../frame/window-notices'
import { useUserExtensionsStore } from './user-extensions'
import { useWindowReloadStore } from './window-reload'

const signature = ({ id, hash }: LoadedExtension): string => `${id} ${hash ?? ''}`

export const useExtensionTrustStore = defineStore('extension-trust', () => {
  const users = useUserExtensionsStore()
  const windowReload = useWindowReloadStore()
  /** Die Orte, nach denen noch zu fragen ist; einer nach dem anderen. */
  const queue = ref<readonly ExtensionPlace[]>([])
  /** Wonach dieses Fenster für den Ordner schon fragte, als `<id> <hash>`: Das fragt es nicht wieder von selbst. */
  const asked = new Set<string>()

  /** Die Erweiterungen eines Orts, denen nicht vertraut wird, mit ihrem Hash. */
  const pending = (at: ExtensionPlace) =>
    users.list.filter(({ place, state, hash }) => place === at && state.kind === 'untrusted' && hash)
  const hashesOf = (at: ExtensionPlace) => Object.fromEntries(pending(at).map(({ id, hash }) => [id, hash ?? '']))
  const remember = () => pending('folder').forEach((one) => asked.add(signature(one)))

  /** Der Ort, nach dem die Frage gerade fragt. */
  const place = computed(() => queue.value.find((at) => pending(at).length > 0))
  const asking = computed(() => place.value !== undefined)
  /** Die Einträge, nach denen die Frage fragt. */
  const waiting = (language: Language): ExtensionEntry[] =>
    awaitingTrust(users.entries(language), place.value ?? 'folder')

  const leaveQueue = (at: ExtensionPlace) => (queue.value = queue.value.filter((one) => one !== at))
  function ask(at: ExtensionPlace = 'folder'): void {
    if (pending(at).length && !queue.value.includes(at)) queue.value = [...queue.value, at]
  }

  /** Lud das Fenster gerade nach einem Entzug neu? Lässt sich das nicht sagen, fragt es wie beim Öffnen. */
  async function justRevoked(): Promise<boolean> {
    try {
      return await api.userExtensions.justRevoked()
    } catch (error) {
      reportError('Vertrauensfrage nach dem Zurücknehmen', error)
      return false
    }
  }

  /** Ist dieses Fenster das erste, das nach diesem Inhalt der Nutzerdaten fragt? Ohne Auskunft fragt es. */
  async function mayAskUser(): Promise<boolean> {
    if (!pending('user').length) return false
    try {
      return await api.userExtensions.claimUserQuestion({ hashes: hashesOf('user') })
    } catch (error) {
      reportError('Vertrauensfrage für die Nutzerdaten', error)
      return true
    }
  }

  /** Beim Öffnen des Ordners: liest die Liste und fragt, wenn etwas wartet, wonach noch nicht gefragt wurde. */
  async function openFolder(): Promise<void> {
    const [quiet] = await Promise.all([justRevoked(), users.load()])
    if (quiet) remember()
    if (await mayAskUser()) ask('user')
    if (pending('folder').some((one) => !asked.has(signature(one)))) ask('folder')
  }

  async function answer(trust: boolean): Promise<void> {
    const at = place.value ?? 'folder'
    const hashes = hashesOf(at)
    if (at === 'folder') remember()
    leaveQueue(at)
    if (!trust) return
    const { userExtensions } = api
    await save('Erweiterungen vertrauen', () =>
      at === 'user' ? userExtensions.trustUser({ hashes }) : userExtensions.trust({ hashes })
    )
  }

  async function revoke(at: ExtensionPlace = 'folder'): Promise<void> {
    const { userExtensions } = api
    let reason: string | undefined
    try {
      const revoked = await windowReload.afterQuestions<{ saved: true } | { reason: string }>(() =>
        at === 'user' ? userExtensions.revokeUserTrust() : userExtensions.revokeTrust()
      )
      if (revoked && 'reason' in revoked) reason = revoked.reason
    } catch (error) {
      reportError('Vertrauen zurücknehmen', error)
      reason = 'failed'
    }
    if (reason && reason !== 'canceled') receiveNotice({ message: m().extensions.revokeFailed })
  }

  /** Speichert und liest neu; scheitert das Speichern, sagt es ein leiser Hinweis. */
  async function save(operation: string, call: () => Promise<{ saved: true } | { reason: string }>): Promise<void> {
    try {
      const saved = await call()
      if ('reason' in saved) receiveNotice({ message: m().extensions.trustFailed, calm: true })
    } catch (error) {
      reportError(operation, error)
    }
    await users.load()
  }

  /** Ein anderes Fenster vertraute, was dieses noch als „nicht vertraut“ zeigt: neu lesen. */
  async function trustedElsewhere(hashes: Readonly<Record<string, string>>): Promise<void> {
    if (!pending('user').some(({ id, hash }) => hashes[id] === hash)) return
    await users.load()
    if (!pending('user').length) leaveQueue('user')
  }
  const follow = followOnce(() => [api.userExtensions.onUserTrusted((hashes) => void trustedElsewhere(hashes))])

  return { asking, place, waiting, openFolder, ask, answer, revoke, follow }
})
