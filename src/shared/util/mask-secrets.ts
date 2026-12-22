/** Häufige Schlüsselformate vor der Anzeige ausblenden. Kein vollständiger Schutz für fremde Ausgaben. */
export function maskText(value: string) {
  return value
    .replace(
      /(Bearer\s+|(?:api[-_]?key|token|password|secret|authorization)["']?\s*[:=]\s*["']?)(?:Bearer\s+)?[^\s"',;]+/gi,
      '$1•••'
    )
    .replace(/\b(?:gh[pousr]_|github_pat_|sk-)[\w-]{10,}/g, '•••')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g, '•••')
}
