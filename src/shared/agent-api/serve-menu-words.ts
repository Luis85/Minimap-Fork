/** Die Wörter des Menüs im Terminal von `minimap serve` (remote-control/482), aus dem Katalog (`serve.menu` in `agent-cli.ts`). */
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

type FixedOfLog = 'open' | 'title' | 'all' | 'onlyProblems' | 'following' | 'empty' | 'filterKey' | 'keys'

export interface ServeMenuWords extends Readonly<Record<Fixed, string>> {
  readonly since: (time: string) => string
  readonly devices: (count: number) => string
  readonly problems: (warnings: number, errors: number) => string
  readonly right: (name: string, on: boolean) => string
  readonly askRemove: (name: string) => string
  readonly askTakeBack: (chat: string) => string
  readonly log: Readonly<Record<FixedOfLog, string>> & {
    readonly levels: Readonly<Record<'error' | 'warn' | 'info' | 'debug', string>>
    readonly paused: (newer: number) => string
  }
}
