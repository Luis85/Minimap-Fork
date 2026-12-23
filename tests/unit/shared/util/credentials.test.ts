import { describe, expect, it } from 'vitest'
import { hasCredentials, maskCredentials } from '@src/shared/util/credentials'

const KEY_BODY = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC\nAbCdEf0123456789+/abcdefghijk==\n'
const BEGIN = '-----BEGIN RSA PRIVATE KEY-----'
const END = '-----END RSA PRIVATE KEY-----'

describe('maskCredentials ersetzt nur den geheimen Teil (always-on-agents/29)', () => {
  it.each([
    ['Bearer', 'Authorization: Bearer abc.def-123 abgelehnt', 'Authorization: Bearer *** abgelehnt'],
    ['Basic, klein', 'authorization: basic dXNlcjpwYXNz\nweiter', 'authorization: basic ***\nweiter'],
    ['Bearer in Anführungszeichen', '-H "Authorization: Bearer abc" -v', '-H "Authorization: Bearer ***" -v'],
    ['URL', 'fatal: https://luis:geheim@github.com/a/b.git', 'fatal: https://***@github.com/a/b.git'],
    ['sk-…', `key sk-${'a'.repeat(20)} falsch`, 'key *** falsch'],
    ['gh?_…', 'remote: ghp_abcdefghijklmnopqrstuv ungültig', 'remote: *** ungültig'],
    ['privater Schlüssel', `vorher\n${BEGIN}\n${KEY_BODY}${END}\nnachher`, 'vorher\n***\nnachher'],
    ['privater Schlüssel ohne Ende', `vorher\n${BEGIN}\n${KEY_BODY}`, 'vorher\n***'],
    ['privater Schlüssel ohne Anfang', `${KEY_BODY}${END}\nnachher`, '***\nnachher']
  ])('%s', (_form, text, masked) => {
    expect(hasCredentials(text) || text.startsWith(KEY_BODY)).toBe(true)
    expect(maskCredentials(text)).toBe(masked)
  })

  it.each([
    ['API_KEY=abc123 npm ci', 'API_KEY=*** npm ci'],
    ['npm_config__authToken=abc', 'npm_config__authToken=***'],
    ['client_secret = abc rest', 'client_secret = *** rest'],
    ['Db.Password= abc', 'Db.Password= ***'],
    ['--token=abc --verbose', '--token=*** --verbose'],
    ['PASSWORD="ein langer \\" Satz" --verbose', 'PASSWORD="***" --verbose'],
    ["$env:MY_SECRET = 'a b' ; npm ci", "$env:MY_SECRET = '***' ; npm ci"],
    ['TOKEN="ohne Ende\nnächste Zeile', 'TOKEN="***\nnächste Zeile'],
    ['PASSWORD=ab"cd ef', 'PASSWORD=*** ef'],
    ['{"cmd":"API_KEY=abc","ok":true}', '{"cmd":"API_KEY=***","ok":true}'],
    ['AUTH_TOKEN=Bearer abc123', 'AUTH_TOKEN=*** ***'],
    [`PRIVATE_KEY="${BEGIN}\n${KEY_BODY}${END}"\nweiter`, 'PRIVATE_KEY="***"\nweiter']
  ])('Zuweisung: %s', (text, masked) => {
    expect(maskCredentials(text)).toBe(masked)
  })

  it.each([
    'tokens: 120',
    'max_tokens=4096 keyboard=de secretary=ja',
    'Unexpected token } in JSON',
    'if (key === undefined || token == null) map(key => 1)',
    'API_KEY=\nnpm ERR! code ELIFECYCLE',
    'API_KEY="" fehlt',
    'https://registry.npmjs.org:443/paket@1.2.3'
  ])('gewöhnliche Diagnose bleibt: %s', (text) => {
    expect(maskCredentials(text)).toBe(text)
  })

  it('hasCredentials erkennt Zuweisungen weiter nicht', () => {
    expect(hasCredentials('API_KEY=abc PASSWORD="x"')).toBe(false)
  })

  it('ein zweites Maskieren ändert nichts', () => {
    const parts = [
      ...['KEY', 'token', '=', ' = ', '"', "'", '\\', ' ', '\n', ',', 'abc', '***', '@', ':', '://', 'u:p@'],
      ...['Bearer ', 'basic', 'sk-', 'x'.repeat(20), 'ghp_', BEGIN, END]
    ]
    // Fester linearer Kongruenzgenerator: dieselben Texte in jedem Lauf.
    let seed = 29
    const next = (limit: number) => (seed = (seed * 48_271) % 2_147_483_647) % limit
    for (let round = 0; round < 20_000; round++) {
      const text = Array.from({ length: 1 + next(12) }, () => parts[next(parts.length)]).join('')
      const once = maskCredentials(text)
      expect(maskCredentials(once), JSON.stringify(text)).toBe(once)
    }
  })

  it.each([
    'a',
    ' ',
    '"',
    'KEY',
    'KEY ',
    'KEY=',
    'KEY="',
    "KEY='\\",
    'Bearer ',
    'Bearer "',
    '://a',
    '://a:',
    'sk-',
    '-----BEGIN ',
    `${BEGIN} `,
    '-----END ',
    'A\n'
  ])('bleibt bei langer Ausgabe schnell: %j', (piece) => {
    const long = piece.repeat(Math.ceil(300_000 / piece.length))
    for (const text of [long, `KEY=${long}`, `KEY="${long}`, `Bearer ${long}`, `://a:${long}`, `${BEGIN}${long}`]) {
      const before = performance.now()
      maskCredentials(text)
      expect(performance.now() - before).toBeLessThan(1_000)
    }
  })
})
