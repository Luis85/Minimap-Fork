# 54: Ein Auflöser vom Aufrufer zu den Diensten seiner Umgebung, mit Rezept

**What to build:** Der Handler einer Operation bekommt die Dienste der Umgebung seines Aufrufers aus einem einzigen Auflöser, nicht aus einem Fenster; das Rezept für eine neue Operation beschreibt den Weg, den jede Gruppe der übrigen Bereiche geht.

**Type:** task

**Blocked by:** workflow-board/67, 43, 47

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 80, 97, 107

**Anforderungen:** A1, A2, A4

Die Erhebungen unter `.scratch/architecture/research/einordnung/` zeigen: Kein Eintrag des Fenstervertrags nimmt die Umgebung als Argument, alle lesen sie aus dem rufenden Fenster.

## Abnahmekriterien

- [ ] Ein Auflöser liefert zu einem Aufrufer (`owner`, `external`, `minimap-agent`) die Dienste seiner Umgebung oder einen geschlossenen Grund; die drei Operationen aus workflow-board/67 nutzen ihn.
  - Prüfung: standard · Unit-Test je Art von Aufrufer; Test: kein Handler der drei Operationen liest ein Fenster · manual
- [ ] Ein Dienst, der heute beim ersten Aufruf aus einem Fenster entsteht, entsteht über den Auflöser auch ohne Fenster und endet mit seiner Umgebung, nicht mit einem Fenster.
  - Prüfung: critical · Test im Zusammenbau: Umgebung ohne Fenster öffnen, Dienst rufen, Umgebung schließen, kein Dienst bleibt · manual
- [ ] `docs/howto/neue-operation-der-agenten-api.md` beschreibt den Weg für einen Eintrag des Fenstervertrags: Operation definieren, Handler mit Auflöser, Route des Fensters auf denselben Handler, Tests ohne Fenster und je Art von Aufrufer, Strom statt Ereignis.
  - Prüfung: standard · Dokument im Diff; der Regeltest der Dokumente läuft · manual
- [ ] Das Rezept nennt, welche Dateien mehrere Gruppen eines Bereichs teilen (Vertrag des Bereichs, Routen, Liste der Operationen), damit Gruppen eines Bereichs nacheinander gebaut werden.
  - Prüfung: review · Abschnitt im Rezept · manual

## Comments
