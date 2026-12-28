export declare function startFeed(): Promise<{
  url: string
  serve(folder: string, broken: boolean): void
  requests(): number
  close(): Promise<void>
}>
