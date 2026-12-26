/**
 * Die Vertrauensfrage je Ordner im Fenster (erweiterungen/11, Q7): Öffnet das Fenster einen Ordner, dessen
 * Erweiterungen unter `.minimap/extensions/` nicht vertraut sind, fragt es einmal (`openFolder`). Gefragt wird nach
 * dem Inhalt: Nach „Nicht starten“ fragt dasselbe nicht wieder von selbst, nach einer Änderung schon, je Erweiterung
 * mit „neu“ oder „geändert“. Der Knopf „Vertrauen…“ der Liste fragt jederzeit (`ask`).
 *
 * „Vertrauen und starten“ vertraut genau den Hashes, nach denen gefragt wurde; was sich seitdem änderte, fragt erneut.
 * Danach liest die Liste neu (Store `user-extensions`); was startet, folgt daraus.
 *
 * Zurücknehmen (`revoke`, erweiterungen/96): Erst fragen die Bereiche, etwa nach Zeichnungen auf Seiten (Store
 * `window-reload`). Dann fragt der Hauptprozess nach dem übrigen Ungespeicherten, speichert und lädt das Fenster neu;
 * erst damit endet geladener Code. Die Liste liest hier darum nicht neu: Sie zeigt „nicht vertraut“ erst im neu geladenen Fenster. Dieses fragt
 * nicht gleich wieder (`justRevoked`, E297), als hätte der Nutzer „Nicht starten“ gewählt; beim nächsten Öffnen des
 * Ordners schon. Nach einem Abbruch bleibt alles, wie es war.
 */
import { defineStore } from 'pinia'
import type { Language } from '../../../shared/i18n'
import { ref } from 'vue'
import { api } from '../app/api'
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
  const asking = ref(false)
  /** Wonach dieses Fenster schon fragte, als `<id> <hash>`: Das fragt es nicht wieder von selbst. */
  const asked = new Set<string>()

  /** Die Erweiterungen des Ordners, denen nicht vertraut wird, mit ihrem Hash. */
  const pending = () =>
    users.list.filter(({ place, state, hash }) => place === 'folder' && state.kind === 'untrusted' && hash)
  const remember = () => pending().forEach((one) => asked.add(signature(one)))

  /** Die Einträge, nach denen die Frage fragt. */
  const waiting = (language: Language): ExtensionEntry[] => awaitingTrust(users.entries(language))

  /** Lud das Fenster gerade nach einem Entzug neu? Lässt sich das nicht sagen, fragt es wie beim Öffnen. */
  async function justRevoked(): Promise<boolean> {
    try {
      return await api.userExtensions.justRevoked()
    } catch (error) {
      reportError('Vertrauensfrage nach dem Zurücknehmen', error)
      return false
    }
  }

  /** Beim Öffnen des Ordners: liest die Liste und fragt, wenn etwas wartet, wonach noch nicht gefragt wurde. */
  async function openFolder(): Promise<void> {
    const [quiet] = await Promise.all([justRevoked(), users.load()])
    if (quiet) remember()
    if (pending().some((one) => !asked.has(signature(one)))) asking.value = true
  }

  function ask(): void {
    if (pending().length) asking.value = true
  }

  async function answer(trust: boolean): Promise<void> {
    asking.value = false
    const hashes = Object.fromEntries(pending().map(({ id, hash }) => [id, hash ?? '']))
    remember()
    if (!trust) return
    await save('Erweiterungen vertrauen', () => api.userExtensions.trust({ hashes }))
  }

  async function revoke(): Promise<void> {
    if (!(await windowReload.confirmReload())) return
    let reason: string | undefined
    try {
      const revoked = await api.userExtensions.revokeTrust()
      if ('reason' in revoked) reason = revoked.reason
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

  return { asking, waiting, openFolder, ask, answer, revoke }
})
