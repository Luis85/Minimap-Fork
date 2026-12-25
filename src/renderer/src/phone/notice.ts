/** Wohin ein Tipp auf eine Meldung führt: die Kennung einer Session oder eines Pull Requests, als Hash der Adresse. */
const kinds = ['session', 'pull'] as const
export type NoticeKind = (typeof kinds)[number]
export interface NoticeTarget {
  kind: NoticeKind
  id: string
}

export const noticeOf = (kind: NoticeKind, id: string): string => `${kind}=${id}`

/** Mit oder ohne `#` davor; alles andere, etwa ein Einmalcode, ist keine. */
export function noticeIn(text: unknown): NoticeTarget | undefined {
  const [, kind, id] = (typeof text === 'string' && /^#?(session|pull)=([\w-]{1,100})$/.exec(text)) || []
  const known = kinds.find((one) => one === kind)
  return known && id !== undefined ? { kind: known, id } : undefined
}
