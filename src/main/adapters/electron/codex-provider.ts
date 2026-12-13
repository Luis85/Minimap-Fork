import { app, safeStorage } from 'electron'
import { createAccess } from '../codex/access'
import { planModels } from '../codex/catalogue'
import { protectedStore } from '../codex/credentials'
import { planLogin } from '../codex/plan-login'
import { localServer } from '../codex/process'
import { createCodex } from '../codex/provider'
import { electronShell } from './shell'

export function codexProvider(platform: string, root: string, info: { version: string; packaged: boolean }) {
  // Im Paket bleibt die Freigabe bis zur Kontoabnahme auf den Prüflauf begrenzt.
  const approval = !info.packaged || app.commandLine.hasSwitch('qualify-codex-tools')
  const credentials = protectedStore(root, safeStorage)
  return createCodex({
    access: createAccess(credentials, planLogin(electronShell.openUrl)),
    isolatedProfile: credentials.matches,
    models: planModels,
    server: localServer(platform, root, approval ? 'approval' : 'read-only'),
    version: info.version
  })
}
