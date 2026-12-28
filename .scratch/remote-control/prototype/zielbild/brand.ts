/** Das mitgelieferte Logo für die Offline-Datei und für die Werkbank mit ihrer bestehenden Bildrichtlinie. */
import svg from '../../../../docs/brand/minimap-logo-klein.svg?raw'

export const logo = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
