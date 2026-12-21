/** Einstieg von src/main/autopilot: nur, was andere Ordner brauchen (architecture/108). */
export { createUnattendedStart, type UnattendedStart } from './unattended-start'
export type { UnattendedStartDependencies } from './start-ticket'
export { createAutopilot, type Autopilot } from './watcher'
