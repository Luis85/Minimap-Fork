export declare function startFeed(beforePackage?: () => Promise<void>): Promise<{
  url: string
  serve(folder: string, broken: boolean): void
  requests(): number
  close(): Promise<void>
}>
