/** Was der Strom der Änderungen beim Öffnen über das Gerät und den Rechner sagt. */
export const remoteHeaders = {
  device: 'X-Minimap-Device',
  control: 'X-Minimap-Control',
  start: 'X-Minimap-Start',
  /** Ob der Rechner Pull Requests anbietet. */
  pulls: 'X-Minimap-Pulls',
  /** Ob er eine Inbox und ihre Agenten anbietet. */
  inbox: 'X-Minimap-Inbox',
  /** Die Fassung der Seite, die der Rechner jetzt ausliefert (remote-control/123). */
  page: 'X-Minimap-Page'
} as const
