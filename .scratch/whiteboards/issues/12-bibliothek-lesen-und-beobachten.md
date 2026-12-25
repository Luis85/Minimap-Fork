# 12: Whiteboard-Bibliothek lesen und beobachten

**What to build:** Die Whiteboards eines Projekts mit Gruppen, Vorlagen und Ansichten, der Inhalt eines Boards und die Vorschauen sind über Fenster, CLI und MCP lesbar. Den persönlichen Bereich liest nur der Besitzer im Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, agenten-zugriff/44, app-rahmen/122, workflow-board/68, design-studio/38

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 80, 87, 97, 107, 121, 146, 217, 267

**Anforderungen:** A2, A4, A5, A11, A23

Einträge (7): `library`, `read`, `previewFromTemplate`, `previewTemplate`, `transferPreview`, `show`, `watchFiles` aus `src/shared/contract/whiteboard-library.ts`; dazu die Ereignisse `update` und `files`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/c-whiteboards.md), Gruppe WH-3. Die Operationen trägt die Kern-Erweiterung `canvas` bei, ihre Kennungen beginnen mit `canvas.` (E146); die Namen in der Tabelle sind Vorschläge.

app-rahmen/122 steht als Blocker, weil dort zum ersten Mal das Tor nach dem Wert einer Eingabe entscheidet (`settings.set` nach der Geltung); dieses Ticket nutzt denselben Weg für `scope`. Das Merkmal „nur der Mensch“ aus agenten-zugriff/44 gilt je Operation, nicht je Eingabe. Geteilte Dateien mit 13, design-studio/38 und erweiterungen/57: `src/shared/plugins/canvas/`, `src/main/ipc/plugins/canvas/`.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert für `scope: project` gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Mit `scope: project` (Vorgabe) nimmt jede Operation die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und liest nur Daten dieses Ordners und aus dem Profil nur die Ansichten dieser Umgebung.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Welche Aufrufer eine Operation annimmt, entscheidet das Tor vor dem Handler nach `scope`; der Katalog nennt die Grenze am Eintrag. `scope: personal` nimmt es nur von `owner` an (E267); jeder andere bekommt einen geschlossenen Grund und keine Zugriffsanfrage, und die Antwort nennt weder Namen noch Pfad. Die Vorschau einer Übertragung trägt das Merkmal „nur der Mensch“, weil Quelle oder Ziel immer persönlich ist.
  - Prüfung: critical · Test am Tor: Für `external`, `minimap-agent`, `plugin` und `device` wird bei `scope: personal` kein Handler gerufen, auch nicht beim Abonnieren des Stroms und nicht über `context.call`; Test: Danach ist im Register keine Anfrage offen · manual
- [ ] Ohne Umgebung unterscheidet das Tor nach `scope`: Mit `personal` antworten die Operationen dem Besitzer, mit `project` mit einem geschlossenen Grund. Übertragungen antworten ohne Umgebung immer mit einem geschlossenen Grund; der Strom eines persönlichen Boards liefert dann den Inhalt ohne Dateiknoten.
  - Prüfung: critical · Test mit `owner` ohne Umgebung je Operation und Bereich · manual
- [ ] Ein Board beobachten ist der Strom der Canvas aus design-studio/38 mit der Eingabe `scope`: Er liefert Inhalt und Dateiknoten als Momentaufnahme und Änderungen. `show`, `watchFiles`, `update` und `files` der Bibliothek stehen nicht mehr im Fenstervertrag.
  - Prüfung: standard · Test mit einem Projektboard und einem persönlichen Board mit Dateiknoten der Umgebung · manual
- [ ] Ein Pfad außerhalb des Bereichs oder ohne die Endung `.canvas` antwortet mit `outside`; Lesen schreibt nichts, auch keinen Index.
  - Prüfung: critical · Test mit Pfaden nach außen; Vergleich des Ordners vor und nach dem Lesen · manual
- [ ] Mit `scope: project` antwortet ein Pfad, der im Profil von Minimap liegt, mit `outside`, und die Suche lässt ihn aus.
  - Prüfung: critical · Test mit einer Umgebung, die das Profil enthält · manual

## Comments

25.12.2026 · Angelegt nach Pull Request #79. E267 beantwortet, wer persönliche Whiteboards liest. Nicht geprüft: ob die Dateioperationen des Katalogs dieselbe Lücke haben, wenn die offene Umgebung das Profil enthält.
