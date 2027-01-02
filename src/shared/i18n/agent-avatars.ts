/** Beschriftungen der gemeinsamen Bildauswahl für Agentenprofile. */
import type { Language } from './language'
import { avatarLabels as de } from './de/agent-avatars'
import { avatarLabels as en } from './en/agent-avatars'

export const avatarLabels: Record<Language, typeof de> = { de, en }
