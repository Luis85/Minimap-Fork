/**
 * `worktree-view` (Renderer, ein Anbieter; vorher `worktreeView` der Renderer-Teile, erweiterungen/08 und 26): Kopf
 * und Teil unter dem Raster in der Ansicht eines Worktrees (`{ type: 'worktree' }`). `top` bekommt `path` und
 * `environmentPath` und bietet `focusHeading()`; `below` dazu `hidden` und `ended` (die beendeten Sessions darin) und
 * meldet `open` mit einer Session. Ohne Anbieter zeigt die Ansicht nur das Raster; fällt der letzte Anbieter weg,
 * schließt eine offene Ansicht zum Raster.
 */
import { defineCapability } from './define'

export const worktreeView = defineCapability({
  name: 'worktree-view',
  rule: 'one',
  renderer: { methods: {}, components: ['top', 'below'] }
})
