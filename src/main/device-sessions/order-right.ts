/**
 * Ein Auftrag vom Handy löst nie mehr aus, als sein Absender selbst freigeben dürfte (remote-control/368): Gilt im Chat
 * eine gemerkte Erlaubnis, handelt der Agent ohne Rückfrage, und dann braucht schon der Auftrag das Recht für Freigaben.
 * Die eine Regel für jeden Weg: Folgeauftrag, Nachricht in den laufenden Auftrag, wartende Nachricht, Fortsetzen und
 * Wecken. Gefragt wird beim Annehmen und noch einmal unmittelbar vor der Übergabe.
 */
import type { NativeItem, RemoteSources } from './sources'

/** Ob in diesem Chat etwas ohne Rückfrage geht, weil es jemand für den Chat erlaubt hat. */
export const actsUnasked = (item: Pick<NativeItem, 'grants'>): boolean => item.grants().length > 0

/** `approves`: ob der Absender jetzt das Recht für Freigaben hat. */
export const mayOrder = (item: Pick<NativeItem, 'grants'>, approves: () => boolean): boolean =>
  !actsUnasked(item) || approves()

/** Ob das Gerät mit dieser Kennung jetzt das Recht für Freigaben hat; ein entferntes hat keines. */
export const controlsOf = ({ devices, serving }: Pick<RemoteSources, 'devices' | 'serving'>, device: string): boolean =>
  [devices, serving?.devices].some((stock) => stock?.list().some(({ id, control }) => id === device && control))
