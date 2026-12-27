/** Der Schlüssel dieses Rechners für die Kennungen, unter denen das Handy Sessions, Projekte und Pull Requests kennt. */
export interface PhoneKey {
  /** Immer derselbe, auch nach einem Neustart; ließ er sich nicht speichern, gilt er, bis die App endet. */
  read(): string
}
