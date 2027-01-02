/** Je eine Eingabe für den Vergleich der Zugänge und die Prüfung der Stufen (dateien/93, 94, 97). */
export const fileExamples = (path: string, version: string) => ({
  'files.link-target': { path },
  'files.existing-files': { paths: [path] },
  'files.review-source': { path, version },
  'files.review-current': { path, version },
  'files.markdown-current': { path, expectedHash: 'a'.repeat(40) },
  'files.external-image': { address: 'https://example.org/a.png', once: false },
  'files.document-image': { path: '.scratch/alpha/issues/assets/01-a-1.png' },
  'files.review-notes': { path },
  'files.link-excerpt': { path },
  'files.markdown-links': { path },
  'files.markdown-suggestions': {},
  'files.read': { path },
  'files.watch': { path },
  'files.watch-folder': { path: '' },
  'files.search': {},
  'files.search-text': { query: 'finde' },
  'files.search-snapshot': {},
  'files.search-text-snapshot': { query: 'finde' },
  ...writeExamples(path),
  'files.show-preview': { slot: 'p1', path }
})

const data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+X2NDWQAAAABJRU5ErkJggg=='

export const writeExamples = (path: string, id = '11111111-1111-4111-8111-111111111111') => ({
  'files.save': { path, text: 'Neu', expectedHash: null },
  'files.delete': { paths: [path], permanent: true },
  'files.export-diagram': { path, format: 'png', name: 'Plan', data },
  'files.save-document-image': { path, directory: 'Bilder', name: 'Bild', data },
  'files.save-review-note': { path, action: 'create', body: 'Warum?' },
  'files.history-list': { path },
  'files.history-open': { path, id },
  'files.history-checkpoint': { path, text: 'Prüfung', kind: 'review' },
  'files.history-name': { path, text: 'Entwurf', name: 'Anfang' },
  'files.history-restore': { path, id, current: 'Jetzt' },
  'files.history-remove': { path, id }
})
