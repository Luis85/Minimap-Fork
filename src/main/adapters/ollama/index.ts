/** Der Anbieter „Ollama“ mit seinen echten Teilen: HTTP zu `127.0.0.1` und die Suche nach der Installation. */
import { OLLAMA_DEFAULT_PORT } from '../../../shared/sessions/ollama'
import type { PlatformId } from '../../ports/host-platform'
import { ollamaHttp } from './http'
import { ollamaInstalled } from './install'
import { ollamaProvider } from './provider'

export function ollamaOn(system: PlatformId, port: () => number = () => OLLAMA_DEFAULT_PORT) {
  return ollamaProvider({ api: ollamaHttp(port), installed: () => ollamaInstalled(system) })
}
