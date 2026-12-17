/**
 * Die Symbole der Treffer in der Suche, Namen aus `AppIcon.vue`. In shared, weil auch die Daten einer
 * Kern-Erweiterung ihren Befehlen ein Symbol geben (`icon` in `src/shared/plugins/define.ts`) und reine Module
 * der Oberfläche die Teile der Erweiterungen nicht importieren (Zone `renderer-plugins`, erweiterungen/03).
 */
export type SearchIcon =
  | 'plus'
  | 'terminalPlus'
  | 'terminal'
  | 'folder'
  | 'file'
  | 'settings'
  | 'save'
  | 'history'
  | 'panel'
  | 'cards'
  | 'board'
  | 'layers'
  | 'app'
  | 'arrow'
  | 'close'
  | 'play'
  | 'stop'
  | 'code'
  | 'branch'
  | 'chat'
  | 'ticket'
  | 'list'
