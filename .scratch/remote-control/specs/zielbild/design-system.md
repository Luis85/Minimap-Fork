# Design-System

Woraus die Ansichten von Remote Control bestehen. Zehn Bausteine tragen alle 30 Ansichten. Der [Clickdummy](../../prototype/zielbild/README.md) zeigt sie unter `#design-system` mit ihren Zuständen; der Quelltext liegt in [`parts/`](../../prototype/zielbild/parts). Farben, Schrift und Abstände stehen im [Styleguide](styleguide.md).

**Reihenfolge beim Bauen:** erst eine Komponente von Nuxt UI, dann ihr Theme anpassen, erst dann ein eigener Baustein. Eine eigene Ergänzung steht hier mit dem Grund.

## Gemeinsame Werte

Sie stehen im Theme und gelten für jede Komponente, ohne dass eine Ansicht sie wiederholt.

| Wert | Wo | Gilt für |
| --- | --- | --- |
| Farbrollen | `themeColors` in `theme.mjs` | alle Komponenten über `color` |
| Mindesthöhe 44 px, runde Knöpfe | `themeComponents.button` | jeder Knopf |
| 16 px Schrift, 44 px Höhe | `input`, `textarea`, `select` | jedes Feld |
| Fläche, Text, Linie | `--ui-*` in `theme.css` | alles |

## Bausteine

### Kopf · `ScreenTop`

| | |
| --- | --- |
| Nuxt UI | UButton |
| Ergänzt | Titel, Zeile darunter, „Zurück“ nach der Sitemap |
| Varianten | Liste eines Reiters (ohne „Zurück“), Ansicht darüber |
| Verhalten | „Zurück“ geht dorthin, woher man kam, sonst eine Ebene hoch |
| Regeln | höchstens zwei Aktionen rechts; mehr gehört unter „Mehr“ |
| Im Clickdummy | `#C1`, `#C3`, `#B2` |

### Navigation · `TabBar`

| | |
| --- | --- |
| Nuxt UI | UIcon, UBadge |
| Ergänzt | die Leiste selbst: Nuxt UI hat keine für den unteren Rand |
| Zustände | gewählt, wartet (Zahl), gesperrt ohne Projekt |
| Verhalten | öffnet immer die Liste, nie das zuletzt Geöffnete; bleibt in jeder Ansicht stehen |
| Regeln | Haus ganz links, höchstens fünf Einträge; ein Reiter fehlt, wenn der Rechner ihn nicht anbietet |
| Im Clickdummy | jede Ansicht; mit vier Einträgen in der Lage „Rechner ohne Fenster“ |

### Zeile und Gruppe · `RowButton`, `GroupTitle`

| | |
| --- | --- |
| Nuxt UI | UIcon, daneben UDropdownMenu |
| Ergänzt | die Zeile: Titel, Stand, Nebenzeile, Pfeil |
| Zustände | normal, gedrückt, gezogen |
| Verhalten | Die ganze Zeile öffnet. Langer Druck beginnt das Sortieren, wo es das gibt; dasselbe geht über das Menü |
| Regeln | höchstens drei Angaben in der Nebenzeile, zuerst der Stand; Zweige stehen eingerückt unter ihrem Ursprung |
| Im Clickdummy | `#C1` (Sortieren), `#B1` (nach Geschehen gruppiert), `#E2` |

In B1 führt jede Zeile zu einem Pull Request. Neben dem Titel steht die Zeit der letzten Aktivität. Unter Nummer oder „lokal“ und Fortschritt steht das Ereignis. Bei mehreren Pull Requests fasst UCard die Zeilen zusammen. Im Kopf stehen der Arbeitsstand und die Anzahl. Jede Zeile enthält Nummer oder „lokal“, Titel, Zeit, den Stand als Wort und die letzte Aktivität. Die ganze Zeile öffnet B2. Im Beispiel „Produktsuche“ in `#UC12` gehören Suchindex, Filter und Tastaturbedienung zusammen.

### Stand als Wort · `StateWord`

| | |
| --- | --- |
| Nuxt UI | UBadge, UIcon |
| Ergänzt | die feste Liste der Wörter in `words.ts` |
| Varianten | Plakette, ruhig (in Zeilen und im Kopf) |
| Regeln | nie eine Farbe ohne Wort; kein neues Wort ohne Eintrag in der Liste |
| Im Clickdummy | `#C1`, `#B1`, `#B6`, `#E4` |

### Eingabefeld · `MessageBox`

| | |
| --- | --- |
| Bestand der Handyseite | PhoneComposer und ScreenDock mit ihren Originalstilen |
| Nuxt UI | UButton und USelect für zusätzliche Aktionen in den vorgesehenen Plätzen |
| Ergänzt | Entwürfe je Projekt und Gespräch, „PR erstellen“ am Chat |
| Zustände | leer, mit Text, während eines Laufs, getrennt |
| Verhalten | wächst bis acht Zeilen oder 30 Prozent der Fensterhöhe; ein angefangener Text übersteht jeden Wechsel; neben „Senden“ steht höchstens eine weitere Aktion |
| Regeln | eines je Ansicht, immer am unteren Rand; der Platzhalter sagt, wohin der Text geht |
| Im Clickdummy | `#C3=suche` („PR erstellen“), `#I2` („Lokal“), `#C4`, `#F1` |

### Aktion · UButton

| Variante | Wofür |
| --- | --- |
| `solid` | die eine Hauptaktion der Ansicht |
| `soft` | der nächste sinnvolle Schritt, wenn er nicht der einzige ist |
| `outline`, neutral | eine gleichwertige oder ablehnende Wahl |
| `ghost`, neutral | beiläufig: Kopieren, Abzweigen, Mehr |
| `ghost`, error | Löschen, Archivieren; danach folgt eine Rückfrage |

Zustände: gesperrt (der Grund steht daneben), lädt. Am unteren Rand stehen höchstens zwei Aktionen nebeneinander, die Hauptaktion rechts, wenn die andere abbricht.

### Hinweis · UAlert

| | |
| --- | --- |
| Varianten | über allem (getrennt, neue Fassung), in der Ansicht (Hindernis, Folge) |
| Regeln | Titel sagt, was ist; der Satz darunter, was es bedeutet; der Knopf führt zum nächsten Schritt. Höchstens einer je Hindernis |
| Im Clickdummy | `#UC11`, `#B2`, `#C4`, `#E6` |

Kurze Rückmeldungen („Kopiert“) stehen drei Sekunden über der Navigation und werden vorgelesen. Was man wissen muss, steht nie nur dort.

### Leerer Zustand · UEmpty

Er nennt, was hier stehen würde, und bietet den ersten Schritt an. Fehlt ein Recht, nennt er das Recht und den Weg am Rechner. Im Clickdummy: `#B5`, das Projekt „Archiv“, `#C1` ohne „Sessions starten“, `#Z3`.

### Formular und Prüfansicht · UFormField

| | |
| --- | --- |
| Nuxt UI | UFormField, UInput, UTextarea, USelect, UCheckbox, USwitch, UPinInput |
| Ergänzt | die Liste der Angaben (Ziel, Leserkreis, Basis) vor allem, was nach außen geht |
| Zustände | leer, ausgefüllt, Fehler am Feld, unklarer Ausgang |
| Regeln | Beschriftung immer sichtbar über dem Feld; Fehler erst nach dem Versuch; öffentlich steht in Bernstein da |
| Im Clickdummy | `#C7`, `#F2`, `#I3`, `#E6`, `#B7` |

### Zugangscode und Projektkontext

| Einsatz | Komponente von Nuxt UI | Verhalten |
| --- | --- | --- |
| Koppeln (Z1) | UPinInput in UFormField | Sechs Felder in einer Zeile, je mindestens 44 mal 52 Pixel. Nach einem Fehler steht der Fokus wieder am Anfang, solange ein Versuch bleibt. |
| Projektdetails (C1, I1, B1) | `ScreenTop` | Oben steht das aktive Projekt, darunter der Bereich. Zum Wechseln führt das Haus nach H1. |

### Blatt · `BottomSheet`

| | |
| --- | --- |
| Nuxt UI | UDrawer |
| Ergänzt | Titel und Satz links, Größe höchstens 88 % der Höhe |
| Wofür | eine Rückfrage zu dem, was darunter offen ist, und „Mehr“ |
| Regeln | kein Blatt über einem Blatt; was mehr als eine Entscheidung braucht, ist eine eigene Ansicht |
| Im Clickdummy | `#C8`, die Rückfrage vor „Veröffentlichen“ in `#UC9`, Enter in `#C3=terminal` |

## Nur an einer Stelle

| Teil | Nuxt UI | Warum eigen |
| --- | --- | --- |
| Karte (`#C2`) | UButton, UIcon | Ein frei verschiebbarer Baum ist keine Komponente von Nuxt UI. Zettel, Linien und Zoom sind eigener Code |
| Pfad (`#C6`) | UTimeline | nur die Stationen sind angepasst |
| Verlauf im Chat (`#C3`) | UCollapsible, UButton | Nuxt UI hat eigene Chat-Komponenten. Sie bringen Verhalten für eine KI-Bibliothek mit, das hier der Rechner übernimmt; beim Bauen noch einmal prüfen |
| Bereiche und Reiter (`#B1`, `#B2`) | UTabs | nur schmaler gesetzt, damit vier Reiter bei 320 px rollen |
| Belegter Kontext (`#C8`) | UProgress | unverändert |

## Wo der Einsatz zu sehen ist

| Was | Baustein | Ansicht |
| --- | --- | --- |
| Navigation | Navigation, Kopf | `#H1`, `#C1`, `#B1` |
| Listen | Zeile, Gruppe, Stand | `#C1`, `#B1`, `#I1` |
| Eingaben | Eingabefeld, Formular | `#C3=suche`, `#C7` |
| Aktionen | UButton, Blatt | `#C3`, `#C8`, `#B2` |
| Hinweise | UAlert, UEmpty | `#UC11`, `#B5`, `#Z3` |
