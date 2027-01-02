export interface Io {
  input: () => string
  out: (text: string) => void
  err: (text: string) => void
}
export function runRecord(given: string[], outside: Io): number
