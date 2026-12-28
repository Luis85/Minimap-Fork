/**
 * Das Lesen der Sessions und Verläufe als benannte Vorgänge (remote-control/361): `sessions-data.…` für die Liste und
 * einzelne Sessions, `transcripts.…` für alles, was aus einem Verlauf gelesen wird. Verläufe werden viele MB groß; ohne
 * Namen stünde ihr Lesen in der Aufzeichnung als Zeit, die niemand erklärt.
 */
import type { MainThreadWatch } from '../diagnostics'
import type { ClaudeData } from '../ports/claude-data'

export function namedTranscripts<T extends Pick<ClaudeData, 'watchTranscripts'>>(
  data: T,
  { namedAll }: Pick<MainThreadWatch, 'namedAll'>
): T {
  return {
    ...namedAll(data, 'sessions-data'),
    watchTranscripts: async (...args: Parameters<ClaudeData['watchTranscripts']>) =>
      namedAll(await data.watchTranscripts(...args), 'transcripts')
  }
}
