/** Einstieg von src/main/settings: nur, was andere Ordner brauchen (architecture/108). */
export { createSettings, type Settings } from './settings'
export { openSettings, type OpenedSettings, type ProfileSettingsBase } from './open'
export { createSettingsLayer, type SettingsEvents } from './layer'
export { createSecretBox } from './secret-move'
export { noWorktrees, rememberingWorktrees } from './worktree-values'
export { ollamaSettings } from './ollama'
export { createExtensionSettings, type ExtensionInstance, type ExtensionSettings } from './extensions'
