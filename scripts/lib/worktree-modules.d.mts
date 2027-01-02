export function whyPackagesDiffer(main: string, tree: string): string | undefined
export function whyNotShared(main: string, tree: string): string | undefined
export function prepareModules(parts: {
  main: string
  tree: string
  windows: boolean
  install: (tree: string) => boolean
  log: (line: string) => void
}): boolean
