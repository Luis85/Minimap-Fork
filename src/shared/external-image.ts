/** Nur öffentliche DNS-Namen per HTTPS auf dem Standardport, ohne Zugangsdaten. */
export function imageAddress(value: string, base?: URL) {
  try {
    const url = new URL(value, base)
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.href.length > 4096)
      return undefined
    const host = url.hostname
    if (!/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z][a-z0-9-]*$/i.test(host)) return undefined
    if (/\.(localhost|local|localdomain|internal|lan|home|home\.arpa)$/i.test(host)) return undefined
    url.hash = ''
    return url
  } catch {
    return undefined
  }
}
