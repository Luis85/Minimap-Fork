/** Text in die Zwischenablage des Handys; `false`, wenn der Browser es nicht zulässt. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
