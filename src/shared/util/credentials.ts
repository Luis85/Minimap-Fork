/**
 * Zugangsdaten in freiem Text. `hasCredentials` erkennt sie, damit ein Aufrufer verweigert; `maskCredentials` ersetzt
 * sie, damit eine Diagnose lesbar bleibt (always-on-agents/29). Beide teilen sich die Muster. Zuweisungen wie
 * `API_KEY=…` kennt nur die Maske: Sonst verweigerten Aufrufer von `hasCredentials` mehr als bisher.
 */
const authorization = String.raw`\b(?:Bearer|Basic)\s+\S+`
const keyBegin = '-----BEGIN [\\w ]*PRIVATE KEY-----'
const keyEnd = '-----END [\\w ]*PRIVATE KEY-----'
const urlLogin = String.raw`:\/\/[^/\s:]+:[^/\s]+@`
const knownToken = String.raw`\b(?:sk-[\w-]{16,}|gh[pousr]_\w{20,})`

const credentials = new RegExp([authorization, keyBegin, urlLogin, knownToken].join('|'), 'i')

export function hasCredentials(text: string): boolean {
  return credentials.test(text)
}

const MASK = '***'

/**
 * Ein privater Schlüssel als Ganzes. Ohne Ende reicht er bis zum Schluss des Textes; fehlt der Anfang (die Ausgabe
 * wurde im Schlüssel abgeschnitten), zählt der Text davor, solange er wie ein Schlüssel aussieht.
 */
const keyBlocks = new RegExp(`${keyBegin}(?:[\\s\\S]*?${keyEnd}|[\\s\\S]*)|^[A-Za-z0-9+/=\\s]*${keyEnd}`, 'gi')
const authorizations = new RegExp(authorization, 'gi')
const urlLogins = new RegExp(urlLogin, 'gi')
const knownTokens = new RegExp(knownToken, 'gi')

/**
 * `NAME=Wert`, der Name endet auf KEY, TOKEN, SECRET oder PASSWORD; keine Vergleiche (`==`) und Pfeile (`=>`). Der
 * Wert steht in Anführungszeichen, auch ohne schließendes bis zum Zeilenende, oder reicht bis zum Leerraum; ein
 * Anführungszeichen vor einem Trenner gehört zum Text darum (`"API_KEY=abc",`). Den Namen davor sucht das Muster
 * nicht, sonst liefe es auf langen Wörtern quadratisch.
 */
const assignments =
  /((?:KEY|TOKEN|SECRET|PASSWORD)["']?[ \t]*=(?![=>])[ \t]*)(?:(")(?:\\.|[^"\\\r\n])+|(')[^'\r\n]+|[^\s"'](?:[^\s"']|["'](?![\s,;:)\]}]|$))*)/gi

/** Das Wort vor den Zugangsdaten und ein Anführungszeichen dahinter bleiben stehen. */
function maskAuthorization(found: string): string {
  const scheme = /^\w+\s+/.exec(found)?.[0] ?? ''
  return scheme + MASK + (/["'][,;)}\]]{0,2}$/.exec(found)?.[0] ?? '')
}

/** Ersetzt nur den geheimen Teil durch `***`; Namen und der übrige Text bleiben. Ein zweites Mal ändert nichts. */
export function maskCredentials(text: string): string {
  return text
    .replace(keyBlocks, MASK)
    .replace(authorizations, maskAuthorization)
    .replace(urlLogins, `://${MASK}@`)
    .replace(knownTokens, MASK)
    .replace(assignments, (_found, name: string, double = '', single = '') => `${name}${double}${single}${MASK}`)
}
