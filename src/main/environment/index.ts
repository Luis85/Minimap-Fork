/** Einstieg von src/main/environment: nur, was andere Ordner brauchen (architecture/108). */
export { PARALLEL_READS, isFolder, listFolders, resolveFolder } from './folders'
export { createEnvironmentOpener, type EnvironmentOpener } from './open-environment'
export { createEnvironmentServices } from './environment-services'
export { createEnvironmentWatch } from './environment-watch'
export { createWatchHubs } from './watch-hub'
export { createEnvironmentFile, type EnvironmentFile } from './environment-file'
