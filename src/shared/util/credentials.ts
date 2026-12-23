/**
 * Zugangsdaten in freiem Text, ein Satz Muster für drei Zwecke. `hasCredentials` erkennt sie, damit ein Aufrufer
 * verweigert. `maskCredentials` ersetzt sie in Diagnosen durch `***` (always-on-agents/29), `maskText`
 * (`mask-secrets.ts`) vor der Anzeige von Chats und Diffs durch `•••`. Zuweisungen wie `API_KEY=…` und Felder wie
 * `"password": "…"` kennen nur die Masken: Sonst verweigerten Aufrufer von `hasCredentials` mehr als bisher.
 */
const authorization = String.raw`\b(?:Bearer|Basic)\s+\S+`
const keyBegin = '-----BEGIN [\\w ]*PRIVATE KEY-----'
const keyEnd = '-----END [\\w ]*PRIVATE KEY-----'
const urlLogin = String.raw`:\/\/[^/\s:]+:[^/\s]+@`
/** Bekannte Tokens nach ihrem Anfang; die Masken nehmen schon kürzere, etwa abgeschnittene, als die Erkennung. */
const knownToken = (openai: number, github: number) =>
  String.raw`\b(?:sk-[\w-]{${openai},}|(?:gh[pousr]|github_pat)_\w{${github},})`

const credentials = new RegExp([authorization, keyBegin, urlLogin, knownToken(16, 20)].join('|'), 'i')

export function hasCredentials(text: string): boolean {
  return credentials.test(text)
}

/**
 * Ein privater Schlüssel als Ganzes. Ohne Ende reicht er bis zum Schluss des Textes; fehlt der Anfang (die Ausgabe
 * wurde im Schlüssel abgeschnitten), zählt der Text davor, solange er wie ein Schlüssel aussieht.
 */
const keyBlocks = new RegExp(`${keyBegin}(?:[\\s\\S]*?${keyEnd}|[\\s\\S]*)|^[A-Za-z0-9+/=\\s]*${keyEnd}`, 'gi')
const authorizations = new RegExp(authorization, 'gi')
const urlLogins = new RegExp(urlLogin, 'gi')
const knownTokens = new RegExp(knownToken(10, 10), 'gi')

/** Lesbare Wörter hinter `sk-`, etwa im Namen einer Datei (`sk-learn-pipeline-einbauen`); so sieht kein Schlüssel aus. */
const slug = /^sk(?:[-_](?:[a-z]{1,15}|\d{1,4})){2,}$/

/**
 * `NAME=Wert`, der Name endet auf KEY, TOKEN, SECRET oder PASSWORD; keine Vergleiche (`==`) und Pfeile (`=>`). Der
 * Wert steht in Anführungszeichen, auch ohne schließendes bis zum Zeilenende, oder reicht bis zum Leerraum; ein
 * Anführungszeichen vor einem Trenner gehört zum Text darum (`"API_KEY=abc",`). Den Namen davor sucht das Muster
 * nicht, sonst liefe es auf langen Wörtern quadratisch.
 */
const assignments =
  /((?:KEY|TOKEN|SECRET|PASSWORD)["']?[ \t]*=(?![=>])[ \t]*)(?:(")(?:\\.|[^"\\\r\n])+|(')[^'\r\n]+|[^\s"'](?:[^\s"']|["'](?![\s,;:)\]}]|$))*)/gi

/**
 * `name: Wert` in JSON, YAML und Kopfzeilen, nur mit eindeutigem Namen. `Bearer` und `Basic` hat das eigene Muster
 * schon ersetzt; `::` ist Code.
 */
const fields =
  /((?:api[-_]?key|private[-_]?key|token|password|secret|authorization)(["'])?[ \t]*:[ \t]*)(?:(")((?:\\.|[^"\\\r\n])+)|(')([^'\r\n]+)|((?!:|(?:Bearer|Basic)\s)[^\s"',;]+))/gi

/** Kein Base64 mit Name und Passwort, sondern ein Wort: „basic usage“. */
const plainBasic = /^(?:[Bb]asic|BASIC)\s+(?:[A-Za-z]?[a-z]*|\W+)[.,;:!?)]*$/

/** Ob ein Wert ohne eindeutige Umgebung geheim aussieht: Buchstaben und Ziffern, kein Ort in einer Datei. */
function looksSecret(value: string): boolean {
  return value.length >= 6 && /\d/.test(value) && /[a-z]/i.test(value) && !/:|\.[a-z]{1,4}$/i.test(value)
}

interface Masking {
  /** Was statt der Zugangsdaten steht. */
  sign: string
  /** Ob `… KEY=Wert` mit diesem Text vor dem Wort KEY ein Geheimnis ist; TOKEN, SECRET und PASSWORD sind es immer. */
  secretKey: (before: string) => boolean
  /** Ob der Wert eines Felds ohne Anführungszeichen um den Namen geheim ist; mit ihnen (JSON) ist er es immer. */
  secretField: (value: string) => boolean
}

/** Ersetzt nur den geheimen Teil; Namen und der übrige Text bleiben. Ein zweites Mal ändert nichts. */
export function masked(text: string, { sign, secretKey, secretField }: Masking): string {
  return text
    .replace(keyBlocks, sign)
    .replace(authorizations, (found: string) => {
      if (plainBasic.test(found)) return found
      // Das Wort davor und ein Anführungszeichen dahinter bleiben stehen.
      const scheme = /^\w+\s+/.exec(found)?.[0] ?? ''
      return scheme + sign + (/["'][,;)}\]]{0,2}$/.exec(found)?.[0] ?? '')
    })
    .replace(urlLogins, `://${sign}@`)
    .replace(knownTokens, (found) => (slug.test(found) ? found : sign))
    .replace(assignments, (found, name: string, double = '', single = '', at: number, all: string) => {
      if (/^key/i.test(name) && !secretKey(all.slice(Math.max(0, at - 16), at))) return found
      return `${name}${double}${single}${sign}`
    })
    .replace(fields, (found, name: string, quoted, double, inDouble, single, inSingle, plain) => {
      if (!quoted && !secretField(inDouble ?? inSingle ?? plain)) return found
      return `${name}${double ?? single ?? ''}${sign}`
    })
}

/** Für Diagnosen: Sie sollen lesbar bleiben, `token: expected` ist hier meist eine Meldung und kein Geheimnis. */
export function maskCredentials(text: string): string {
  return masked(text, { sign: '***', secretKey: () => true, secretField: looksSecret })
}
