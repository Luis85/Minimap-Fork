export declare function startFeed(beforePackage?: () => Promise<void>): Promise<{
  url: string
  serve(folder: string, broken: boolean, cut?: boolean): void
  requests(): number
  downloads(): number
  manifests(): number
  interruptions(): number
  close(): Promise<void>
}>
