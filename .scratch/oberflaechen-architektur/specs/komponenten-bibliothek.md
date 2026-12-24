# Komponenten-Bibliothek des Rahmens

Stand 24.12.2026 · Profil: komplex · Pull Request: `pr-feature-app-rahmen-als-huelle-6344940` · Schwesterplan: [App-Rahmen als reine Hülle](app-rahmen-als-huelle.md)

Der Plan ist am 24.12.2026 über `intake-work` angelegt. Er hält nur, was der Nutzer gesagt hat und was gezählt ist; Hypothese, Ziel, Anforderungen und Entwurf entstehen in der Phase `discovery`.

## Problem

Drei Anliegen von Luis vom 24.12.2026, im Wortlaut:

1. „Das neue Frontend muss Modals, Dialoge, Notices, Errors, Alerts, etc. Kapseln und den Plugins als Komponente zur Verfügung stellen. Ziel ist, dass der App-Rahmen alles zur Verfügung stellt um die App einfach erweitern zu können und sich im styleguide zu bewegen, wir Standard Komponenten so gut und oft es geht wiedervewenden können. Ich sehe den App-Rahmen als eine Art Framework/Komponenten-Bibliothek, die es ermöglicht eine Enterprise-Software herzustellen.“
2. „Ich würde mich gerne an NuxtUI orientieren um hier klare Trennungen zwischen Komponenten und Plugins zu ermöglichen.“
3. „Im gleiche Zuge möchte ich auch die bisherigen verwendeten Komponenten konsolidieren und soviele Basis Komponenten wie möglich abstrahieren“

Stand heute, gezählt auf `5407e1901` mit `grep` (Größenordnung, nicht je Treffer geprüft):

- `components/ui/` hält 12 Komponenten. Genutzt außerhalb des Ordners: `AppIcon` in 289 Dateien, `ModalDialog` in 109, `LoadingNotice` in 37, `ContextMenu` in 15, `ErrorDetails` in 7, `SwitchButton` und `StatusParts` in je 2. · Quelle: `src/renderer/src/components/ui/`
- Eine Basis-Komponente für Knopf, Feld, Hinweis oder Fehler gibt es nicht. 922 von 1491 `.vue`-Dateien unter `components/` schreiben `<button` selbst, 493 ein `role="alert"` oder `role="status"`, 53 eine Klasse für Hinweis oder Banner. Ein rohes `<dialog>` außerhalb von `ui/` gibt es nicht (die vier Treffer der ersten Zählung sind Kommentare). · Quelle: Zählung
- Das gemeinsame Aussehen liegt heute in CSS, nicht in Komponenten: `src/renderer/src/styles/` mit `buttons.css`, `dialogs.css`, `fields.css`, `forms.css`, `tokens.css` und weiteren. `docs/architecture.md` („Aussehen (CSS)“) schreibt das vor, der Skill `design-system-audit` räumt danach auf. Basis-Komponenten ändern diese Regel. · Quelle: `docs/architecture.md`
- Hinweise laufen über `stores/notices.ts` mit einer geschlossenen Menge fachlicher Arten (`window`, `stop`, `ticket`, `board`, `link-failed`); der Store importiert Typen der Sessions. Dialoge laufen über `stores/dialogs.ts` und 50 Dateien in `components/dialogs/`. Überlagerungen melden sich im Stapel `stores/overlays.ts` an. · Quelle: die genannten Dateien
- `packages/extension-api` gibt keine Komponente heraus. Nutzer-Erweiterungen zeichnen mit der Vue-Instanz der App; `vue`, `pinia` und `@minimap/extension-api` kommen vom Host. · Quelle: `packages/extension-api/template/vite.config.ts` (Q14)
- Das Projekt hat keine UI-Bibliothek und kein Tailwind als Abhängigkeit. · Quelle: `package.json`
- `DESIGN.md` legt Farben, Abstände, Radien und Regeln fest, darunter: Farbe ist Zustand, das Wort steht neben der Farbe, höchstens ein primärer Knopf je Ansicht, keine Schatten. · Quelle: `DESIGN.md`

Bestandsaufnahme der Muster vom 24.12.2026 ([Bericht](../research/bestandsaufnahme-ui-muster.md), Stand `73768dd24`; automatisch erhoben über Vorlagen und statische Klassen, je Muster 2 bis 6 Dateien gelesen, nichts lief):

| Muster | Baustein heute | Vorkommen | Am Baustein vorbei | Varianten |
| --- | --- | --- | --- | --- |
| Knöpfe | CSS `buttons.css` | 2234 in 922 Dateien | 283 ohne gemeinsame Klasse | 584 Klassensätze |
| Dialoge | `ModalDialog.vue`, CSS | 108 direkt, 26 über 5 Schalen | 3 `div[role=dialog]`, 10 `popover` | 107 Klassensätze |
| Hinweise | Store `notices`, 3 Anzeigen | 716 `alert` oder `status` in 493 Dateien | 702 direkt in der Ansicht | 357 ohne Klasse |
| Fehler | `ErrorDetails.vue` | 330 Fehlertexte (Heuristik) | Baustein in 7 Dateien | 32 Fehlerklassen |
| Laden, Leer | `LoadingNotice.vue`; für Leer keiner | 39; dazu 77 Lade- und 197 Leertexte (Heuristik) | 77 und 19 Kreise; alle 197 | 31 Leer-Klassen |
| Felder | CSS `fields.css` | 670 in 358 Dateien | 87 Dateien mit eigenem Aussehen | 94 Klassennamen |
| Schalter | `SwitchButton.vue` | 2; dazu 155 Häkchen | – | 3 Wege für An und Aus |
| Menüs | `ContextMenu.vue`, `usePopupMenu` | 15; 10 weitere `role=menu` | 8 von 10 ohne `.popup-menu` | 7 Klassensätze |
| Reiter, Tooltip, Abzeichen | `.segmented`, `title` | 5 `tablist`; 449 `title`; 300 Status-Elemente | 5 eigene Leisten, 3 eigene Tooltips | 61 Status-Klassen |

Was daraus folgt:

- Das Verhalten der Dialoge ist einheitlich; uneinheitlich ist ihr Rahmen: 107 Klassensätze, 5 Formen der Knopfleiste, `return-focus` an 80 von 108. 9 von 10 `popover`-Flächen melden sich in ihrer Datei nicht im Overlay-Stapel an.
- Knöpfe tragen meist eine gemeinsame Klasse (1905 von 2234) und weichen trotzdem ab: 273 `scoped`-Blöcke setzen eigenes Knopf-Aussehen (84 Werte für `padding`, 15 für `min-height`); 218 Symbolknöpfe in vier Bauweisen.
- 439 von 1238 `scoped`-Blöcken definieren eigenes Aussehen für Knopf, Feld oder Hinweis. 1954 Zeilen gemeinsames CSS stehen 43 943 Zeilen `scoped` gegenüber.
- Ansagen sind nicht einheitlich: `.error` steht mit `alert` (42), mit `status` (10) und ohne Rolle (7). „Erneut versuchen“ gibt es als 50 Knöpfe mit 13 Klassensätzen und 29 Katalogschlüsseln.
- An und Aus gibt es auf drei Wegen: 155 Häkchen, 111 `aria-pressed`, 2 `SwitchButton`.

Grenzen: `:class` nur per Regex, `<component :is>` (60 Stellen) unsichtbar, Klassen aus Elternkomponenten fehlen; Fehler-, Lade- und Leertexte sind Größenordnungen. Nicht belegt bleibt, wo ein Nutzer die Abweichung merkt (Aussehen, Ansage, Fokus); das zeigte nur ein Lauf der App.

## Umfang

Nicht enthalten, weil es im Schwesterplan steht: die Regionen des Rahmens, das Ansichtsregister und die Naht zur Host-API ([A22](app-rahmen-als-huelle.md)).

## Entwurf

Nuxt UI nach seiner Dokumentation (ui.nuxt.com, gelesen am 24.12.2026), als Vorbild für die Schnittstelle (Entscheidung 2):

- Version 4, MIT; über 125 Komponenten. Läuft ohne Nuxt in Vue mit Vite (`@nuxt/ui/vite`, `app.use(ui)`, die Wurzel in `<UApp>`); für Electron nennt die Dokumentation `router: false`.
- Der Installationsbefehl verlangt Tailwind CSS (Syntax der Version 4). Gebaut auf Reka UI und Tailwind Variants; das Plugin bringt automatische Importe mit. `theme.unstyled` nimmt die Klassen des Themes weg, Tailwind bleibt nötig.
- Muster: `UApp` als ein Wirt für Toasts, Tooltips und programmatische Überlagerungen; `useOverlay().create(Komponente).open(props)` gibt ein Promise mit dem Ergebnis; `useToast().add({ title, color, actions })`; Komponenten mit den Props `color`, `variant`, `size` und benannten Slots; semantische Farben.
- Nicht belegt: Zahlen zur Größe des Bündels.

## Entscheidungen

1. **Eigener Plan im selben Bereich** (Luis, 24.12.2026). Der Plan „App-Rahmen als reine Hülle“ hält nur die Naht (dort Entscheidung 42, A22).
2. **Nuxt UI ist zuerst Vorbild für die Schnittstelle** (Luis, 24.12.2026): ein Wirt wie `UApp`, `useOverlay` und `useToast`, Props `color`, `variant`, `size`, benannte Slots. Ob es Abhängigkeit wird, entscheidet ein Versuch in diesem Plan mit gemessener Größe des Bündels (dort Entscheidung 43).
3. **Erst die Bibliothek, dann je Bereich umstellen** (Luis, 24.12.2026): Ein Bereich stellt um, wenn er in Stufe 5 des Schwesterplans umzieht, bei gleichem Aussehen (dort Entscheidung 44).
4. **Erweiterungen bekommen die Komponenten über `@minimap/extension-api`** (Luis, 24.12.2026), als `unstable` markiert; zuerst die Kern-Erweiterungen (dort Entscheidung 45).

## Gates

Profil `komplex` (neuer Vertrag in der Erweiterungs-API, mehr als zwei Bereiche, eine Regel aus `docs/architecture.md` ändert sich), Einstieg in der Phase `discovery` (G1 und G2 sind nicht belegt); beides vom Nutzer bestätigt am 24.12.2026. Der Plan läuft auf dem Pull Request des Schwesterplans weiter (#357).

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-24 | offen | – | Problem aus den Anliegen und einer ersten Zählung; eine Bestandsaufnahme der Muster fehlt |
| G2 | 2026-12-24 | offen | – | Hypothese, Ziel und kleinstes Inkrement fehlen |

## Offene Fragen

- Welche Basis-Komponenten zuerst: Reihenfolge nach Häufigkeit der Muster (Knopf, Dialog, Hinweis, Fehler, Feld, Menü, Schalter, Ladezustand)?
- Was heißt „Enterprise-Software“ als Maß: welche Eigenschaften soll die Bibliothek sichern (Barrierefreiheit, Tastatur, Formulare, Tabellen, Rechte)?
- Wie verhält sich eine Basis-Komponente zum CSS des Design-Systems: Sie nutzt dessen Klassen, oder sie ersetzt sie?
- Nuxt UI als Abhängigkeit: Größe des Bündels gegen das Budget des Einstiegs, Tailwind neben den eigenen CSS-Modulen, die Regeln aus `DESIGN.md`.
- Welche Dienste gibt der Rahmen heraus (Dialog öffnen und Ergebnis erwarten, Hinweis zeigen, Fehler melden), und wie verhalten sie sich zu `stores/dialogs.ts`, `stores/notices.ts` und `stores/overlays.ts`?
