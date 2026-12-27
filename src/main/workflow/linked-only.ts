/** Welche Änderungen an Tickets nur eine Verknüpfung waren; die jüngsten genügen, der Wächter meldet gleich danach. */
export function linkedOnly(kept = 100) {
  const seen: string[] = []
  const key = (...parts: [path: string, before: string, after: string]) => JSON.stringify(parts)
  return {
    note(path: string, before: string, after: string): void {
      seen.push(key(path, before, after))
      if (seen.length > kept) seen.shift()
    },
    has: (path: string, before: string, after: string): boolean => seen.includes(key(path, before, after))
  }
}
