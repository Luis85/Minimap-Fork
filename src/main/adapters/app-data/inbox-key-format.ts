// Die persistierte Identität und der lokale Verbindungsnachweis verwenden
// dieselben DER-Bytes. Der Fingerabdruck wird über die SPKI-Darstellung gebildet.
const format = 'der'
export const inboxPrivateKeyEncoding = { format, type: 'pkcs8' } as const
export const inboxPublicKeyEncoding = { format, type: 'spki' } as const
