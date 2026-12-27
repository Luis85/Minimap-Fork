/**
 * Remote Control am Server (`minimap serve --remote`, remote-control/145): dieselben Quellen wie in der App, begrenzt auf
 * die beim Start gewählten Projekte. Andere laufende Sessions, zuletzt geöffnete Projekte und Fenster am selben Kern
 * gehören nicht dazu. Ein Terminal ist nur lesbar: Es gehört einem Fenster, und das kennt der Server nicht.
 */
import { basename } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteSources } from './sources'

/** `open`: die gewählten Projekte, die gerade offen sind, bei jeder Frage neu gelesen. */
export function servedSources(
  sources: RemoteSources,
  { host, devices, certificate }: Pick<NonNullable<RemoteSources['serving']>, 'host' | 'devices' | 'certificate'>,
  open: () => readonly AbsolutePath[]
): RemoteSources {
  return {
    ...sources,
    ...{ host, devices, certificate },
    served: () => open().map((path) => ({ path, name: basename(path) || path })),
    registry: { environmentPages: () => [] },
    recentEnvironments: () => [],
    // Die Auswahl steht mit dem Start fest: Vom Handy geht nichts weiter auf.
    openProject: async () => {},
    autoStart: false,
    // Nur die Freigabe der App führt Draft-PRs nach und nimmt Wünsche der Agenten an: Zwei täten es doppelt.
    publish: undefined,
    publishWork: undefined,
    agentWakes: undefined,
    shared: undefined
  }
}
