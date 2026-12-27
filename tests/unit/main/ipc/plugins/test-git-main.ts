import { onTestFinished } from 'vitest'
import { gitAssembly } from '@tests/git/real-git'

/** Womit `mainPlugins` den Haupt-Teil von Git bindet wie beim App-Start, ohne Zugriff auf das System. */
export function testGitMain() {
  const assembly = gitAssembly()
  onTestFinished(assembly.dispose)
  return assembly.main
}
