/**
 * Die Operationen des Katalogs, die jedes Nutzer-Plugin rufen darf, ohne sie im Manifest unter `calls` zu nennen
 * (agenten-zugriff/48, E162): genau die, auf die die API v1 fällt. Bisher `environment.active` (`view.windows`) und das
 * Lesen der Tickets (`board.show`); die übrigen Einträge der API haben noch keine Operation im Katalog und kommen mit
 * erweiterungen/62 dazu. Für eine Kern-Erweiterung gibt es keine Grundfläche.
 */
export const EXTENSION_API_CALLS = ['view.windows', 'board.show'] as const
