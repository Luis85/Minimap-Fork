/** Die Wörter des Menüs im Terminal von `minimap serve` (remote-control/482, 516), aus dem Katalog (`serve.menu` in `agent-cli.ts`). */
type Fixed =
  | 'title'
  | 'remoteOn'
  | 'remoteOff'
  | 'pair'
  | 'pairWaits'
  | 'newCode'
  | 'tooSmall'
  | 'manage'
  | 'turnOn'
  | 'turnOff'
  | 'askOff'
  | 'remove'
  | 'stop'
  | 'askStop'
  | 'stopping'
  | 'yes'
  | 'no'
  | 'back'
  | 'keys'

type FixedOfRolling = 'open' | 'title' | 'all' | 'filtered' | 'following' | 'empty' | 'filterKey' | 'keys'

/** Eine mitlaufende Ansicht; `filtered`: was dasteht, wenn sie nur das Wichtige zeigt. */
export interface RollingWords extends Readonly<Record<FixedOfRolling, string>> {
  readonly paused: (newer: number) => string
}

export interface ServeMenuWords extends Readonly<Record<Fixed, string>> {
  readonly since: (time: string) => string
  readonly devices: (count: number) => string
  readonly problems: (warnings: number, errors: number) => string
  readonly right: (name: string, on: boolean) => string
  readonly askRemove: (name: string) => string
  readonly askTakeBack: (chat: string) => string
  readonly log: RollingWords & { readonly levels: Readonly<Record<'error' | 'warn' | 'info' | 'debug', string>> }
  /** Die Ereignisse (remote-control/516); `times`: wie viele gleichartige eine Zeile zusammenfasst. */
  readonly events: RollingWords & { readonly times: (count: number) => string }
  /** Das Leistungsprotokoll (remote-control/516); `columns`: was über den Werten steht. */
  readonly performance: RollingWords &
    Readonly<Record<'on' | 'off' | 'turnKey' | 'runs', string>> & {
      readonly columns: Readonly<Record<'load' | 'memory' | 'free' | 'chats' | 'pause', string>>
      readonly started: (file: string) => string
    }
}
