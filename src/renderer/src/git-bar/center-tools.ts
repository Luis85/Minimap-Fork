export type CenterTool =
  | { kind: 'compare'; base: string; tip: string }
  | { kind: 'tree'; hash: string; path: string }
  | { kind: 'ignored' }
  | { kind: 'versions'; hash: string | null; path: string }
