# Tabs im Hauptbereich

Über dem Hauptbereich steht eine Leiste mit **Tabs**. Ein Tab hält eine Ansicht des Hauptbereichs: einen **Workspace** mit seiner Anordnung von Feldern oder eine Seite (Feature Backlog, Board, Inbox, Workflows, Einstellungen, eine Session oder Datei allein). Workspaces werden so zu Tabs, die nebeneinander offen bleiben. Der **lose Tab** übernimmt, was heute Detailansicht und behaltene Anordnung leisten: Wer aus dem Workspace kurz ins Board geht, kommt mit einem Klick zurück, ohne Zurück und ohne Umschalter.

- Entschieden im Grilling vom 2026-12-20 (Fragen 1 bis 19, unten als Entscheidungen 1 bis 19).
- Löst „Keine Tabs“ ab, das nur in einem Feld weiter gilt: [ADR 0033](../../../docs/adr/0033-tabs-im-hauptbereich.md).
- Grundlagen: [Stand im Code](../research/tabs/code-stand.md), [Vergleich mit anderen Programmen](../research/tabs/vergleich-andere-programme.md), [Felder](felder.md), [Gespeicherte Anordnungen](gespeicherte-anordnungen.md), [Ribbon und Seitenleiste](seitenleiste.md).
- Clickdummy: [`prototype/tabs/`](../prototype/tabs/README.md).
- Begriffe: **Tab**, **Workspace-Tab** und **loser Tab** in [`GLOSSARY.md`](../../../GLOSSARY.md).

## Was heute stört

1. Der Hauptbereich zeigt genau eine Ansicht. Wer aus dem Workspace ins Board, die Inbox oder eine Session allein geht, legt die Anordnung hinter die Seite (`parked`) und findet sie nur über den Eintrag Workspace, Zurück oder den Umschalter wieder.
2. Es gibt höchstens eine Anordnung zur Zeit. Mehrere Workspaces sind gespeichert, aber nie zugleich offen; jeder Wechsel geht durch den Umschalter (Mod+Shift+L) und setzt den Verlauf zurück.
3. Was in einer gerade nicht gezeigten Anordnung dich braucht, steht nur im Ribbon und in der Titelzeile, nicht dort, wo es liegt.
4. Ein Klick auf Kachel, Baum oder Explorer öffnet die Detailansicht, eine eigene Betriebsart neben Workspace und Seiten (abweichend von `felder.md`, „Öffnen“).

## Entscheidungen

1. **Ein Tab hält eine Ansicht des Hauptbereichs**: einen Workspace (Anordnung von Feldern) oder eine Seite, auch eine Session oder Datei allein. Keine Tabs innerhalb eines Felds; ein Feld zeigt weiter genau eins.
2. **Reihenfolge der Ziele:** (1) aus dem Workspace zu einer Seite und zurück ohne behaltene Anordnung und ohne Zurück; (2) mehrere Workspaces nebeneinander offen statt umschalten; (3) sehen, was in einem anderen Tab dich braucht; (4) nach dem Neustart weiter wie zuvor. Die Leiste löst die behaltene Anordnung und die Detailansicht als eigene Betriebsart ab; der Umschalter bleibt als Bibliothek der Workspaces und Vorlagen.
3. **Ein Zuhause je Session und Datei über alle Tabs.** Öffnet man, was schon in einem Tab steht, kommt dieser Tab nach vorn. Nur der vordere Tab wird gezeichnet; Sessions in Tabs dahinter laufen weiter, ihre Terminals hängen wie heute an Kachel oder Seitenleiste (`targetOf`).
4. **Tabs gehören zum Fenster des Ordners** und werden je Ordner gemerkt; es gibt keine Tabs für die ganze App und keine Gruppen über Ordner.
5. **Öffnen:**
   - Workspace-Tabs bleiben, bis man sie schließt; nichts ersetzt ihren Inhalt.
   - Es gibt höchstens einen **losen Tab** (Titel kursiv). Ribbon, Seitenleiste, „Gehe zu“, Suche, Kacheln und Explorer öffnen in ihm und ersetzen seinen Inhalt; er tritt an die Stelle der Detailansicht.
   - Teilen im losen Tab macht ihn zum Workspace-Tab. „Tab behalten“ (Kontextmenü, Doppelklick auf den Tab) macht ihn fest, ohne Workspace zu sein.
   - Mod+Klick, Mittelklick oder „In neuem Tab öffnen“ öffnet einen festen Tab.
   - Steht das Ziel schon in einem Tab, kommt dieser nach vorn (Entscheidung 3).
   - Der Bereich Workspace im Ribbon bringt den zuletzt benutzten Workspace-Tab nach vorn, ohne einen gibt es einen neuen.
   - Die Seitenleiste folgt dem vorderen Tab wie heute dem Hauptbereich (`followedArea`).
6. **Workspace-Tabs und Bibliothek:**
   - Ein gespeicherter Workspace aus Umschalter oder Seitenleiste öffnet als Tab oder bringt seinen Tab nach vorn.
   - Ein neuer Workspace-Tab ist unbenannt („Workspace 2“) und merkt seine Anordnung, solange er offen ist.
   - „Als Workspace speichern …“ benennt ihn und nimmt ihn in die Bibliothek; danach merkt er seine Änderungen selbst wie heute eine gespeicherte Ansicht.
   - Schließen eines gespeicherten Workspace-Tabs lässt ihn in der Bibliothek. Schließen eines unbenannten verwirft seine Anordnung.
   - Sessions laufen beim Schließen weiter; eine Datei mit Ungespeichertem fragt wie beim Schließen eines Felds.
   - Die „Aktuelle Anordnung“ als eigener Eintrag entfällt: Sie ist ein unbenannter Workspace-Tab.
7. **Neustart:** Je Ordner kommen alle Tabs wieder, mit Reihenfolge, vorderem Tab, Inhalt und Anordnung. Nichts startet: keine Session, keine Shell. Beendete Sessions stehen als Leseansicht. Was es nicht mehr gibt (gelöscht, archiviert), fällt weg; ein leerer Tab fällt mit.
8. **Zurück und Vor je Tab**, wie im Browser, im Speicher. Ein Wechsel des Tabs ist kein Schritt. Schließen verwirft den Verlauf des Tabs.
9. **Status im Tab:**
   - Nur „braucht dich“ steht am Tab: Punkt in Amber und Wort („braucht dich“, „2 brauchen dich“). Läuft und frei zeigen nichts.
   - Kein fünfter Zustand „fertig, ungesehen“.
   - Ist der Tab schmal, stehen Punkt und Zahl; das Wort bleibt im Namen für Vorleser und im Tooltip, die Summe in der Titelzeile bleibt (wie Entscheidung 13 in `seitenleiste.md`).
   - Beginnt ein Tab im Hintergrund dich zu brauchen, sagt die App das einmal leise an (`role=status`, `polite`).
10. **Kürzel:**
    - Ctrl+Tab und Ctrl+Shift+Tab (auch Ctrl+PageDown und Ctrl+PageUp): nächster und voriger Tab in der Reihenfolge der Leiste, nicht nach letzter Benutzung.
    - Mod+1 bis Mod+8: Tab 1 bis 8; Mod+9: letzter Tab.
    - Mod+W schließt den aktiven Tab, beim letzten Tab das Fenster (ändert „Cmd/Ctrl+W schließt das Fenster“ aus `felder.md` und ADR 0025).
    - Mod+Alt+T öffnet einen neuen Workspace-Tab. Ctrl+T bleibt frei für die CLI (Claude Code nutzt es); Ctrl+Shift+T bleibt „Neues Terminal“.
    - Die App fängt diese Tasten vor dem Terminal ab, wie `switchesPane` in `terminal-keys.ts`.
11. **Überlauf:** eine Reihe. Tabs werden schmaler bis etwa 120 px, dann rollt die Reihe waagerecht. Rechts öffnet „Alle Tabs“ eine Liste mit Suche. Keine Grenze, kein selbsttätiges Schließen.
12. **Leiste:**
    - Eigene Zeile von etwa 32 px über dem Hauptbereich, unter der Titelzeile, rechts der Seitenleiste.
    - Immer sichtbar, auch mit einem Tab.
    - ✕ am aktiven Tab und beim Darüberfahren.
    - Ziehen ordnet um; Mod+Shift+PageUp und Mod+Shift+PageDown verschieben den aktiven Tab, die neue Stelle wird angesagt.
13. **Begriff:** „Tab“ in beiden Sprachen, dazu „Workspace-Tab“ und „loser Tab“ (_English_: tab, workspace tab, temporary tab). „Reiter“ bleibt vermieden. „Keine Tabs“ gilt nur noch innerhalb eines Felds (ADR 0033).
14. **Clickdummy** für Leiste, Hauptbereich und Seitenleiste mit Beispiel-Sessions (siehe oben).
15. **Eine Seite nur einmal:** Wie Sessions hat jede Ansicht ein Zuhause; Board eines Features, Inbox oder Einstellungen stehen höchstens in einem Tab. Verschiedene Ansichten derselben Art (die Boards zweier Features) dürfen nebeneinander stehen.
16. **Letzter Tab:** Die Leiste ist nie leer. ✕ am letzten Tab zeigt die Session-Übersicht im losen Tab; Mod+W am letzten Tab schließt das Fenster (Entscheidung 10).
17. **Mehrere Fenster eines Ordners:** Jedes Fenster hat eigene Tabs. Gemerkt werden die Tabs des Fensters, das zuletzt schließt, wie heute `layouts.json`. Eine Session bleibt über Fenster hinweg an einem Ort (`showElsewhere`).
18. **Schnitt** wie unter „Tickets“; erst 91 bis 95 als ein Stand nach `main`, die übrigen danach parallel. 100 zuletzt.
19. **Prüftiefe:** standard, review für 91 und 95, critical (Nutzer bestätigt in der echten App) für 94 und 98.

## Tickets

| Ticket | Inhalt | Blocked by |
|---|---|---|
| [91](../issues/91-tabs-als-modell-ohne-sichtbare-aenderung.md) | Tabs als Modell, ohne sichtbare Änderung | – |
| [92](../issues/92-tab-leiste-mit-losem-tab.md) | Tab-Leiste mit losem Tab statt Detailansicht und behaltener Anordnung | 91 |
| [93](../issues/93-workspace-tabs-und-bibliothek.md) | Workspace-Tabs und Bibliothek | 92 |
| [94](../issues/94-ein-zuhause-ueber-alle-tabs.md) | Ein Zuhause je Session und Datei über alle Tabs, nur der vordere Tab gezeichnet | 92 |
| [95](../issues/95-tabs-je-ordner-merken.md) | Tabs je Ordner merken und nach dem Neustart wiederherstellen | 93, 94 |
| [96](../issues/96-zurueck-und-vor-je-tab.md) | Zurück und Vor je Tab | 92 |
| [97](../issues/97-braucht-dich-am-tab.md) | „braucht dich“ am Tab und Ansage | 92 |
| [98](../issues/98-kuerzel-der-tabs.md) | Kürzel der Tabs, Mod+W schließt den Tab | 92 |
| [99](../issues/99-ueberlauf-und-umordnen.md) | Überlauf, „Alle Tabs“ und Umordnen | 92 |
| [100](../issues/100-feld-in-anderen-tab-verschieben.md) | Feld in einen anderen Tab verschieben | 93 |

Reihenfolge: 91 baut nur um. Dann 92; danach 93 und 94 parallel, dann 95. 91 bis 95 gehen als ein Stand nach `main`, weil 92 ohne 93 bis 95 Workspaces nur halb zeigt. 96 bis 99 laufen nach 92 parallel, 100 nach 93 zuletzt.

## Regeln

### Modell

- Das Fenster hält eine geordnete Liste von Tabs und die ID des vorderen Tabs. Jeder Tab hat eine feste ID für seine Lebenszeit, eine Art (`workspace`, `loose`, `kept`) und seine `View`; ein Workspace-Tab dazu die ID seines gespeicherten Workspace oder keine.
- Höchstens ein Tab ist `loose`. Wird ein neuer loser Tab gebraucht, ersetzt der Inhalt den bestehenden; gibt es keinen, entsteht er rechts neben dem aktiven Tab.
- Die heutige `Frame` (`main-view.ts`) ist der Inhalt des vorderen Tabs. `parked` entfällt: Was hinter einer Seite behalten wurde, ist jetzt ein eigener Tab.
- Inhalte: Eine Session, Shell oder Datei steht in höchstens einem Feld über alle Tabs (Erweiterung der Regel aus `felder.md`, „Einmaligkeit“). Dasselbe gilt für Seiten mit gleichem Schlüssel (`viewKey`).

### Zeichnen

- Nur der vordere Tab ist montiert. Ein Wechsel des Tabs ist ein `navigate` auf die `View` des Ziels mit `adoptIds`, wie Zurück und Vor; ungespeicherte Dateien fragen dabei nicht, denn sie verlassen ihr Feld nicht (der Entwurf bleibt je Pfad in `editing.ts`).
- Terminals in Tabs dahinter hängen an Kachel oder rechter Seitenleiste (`targetOf`), ohne neues `attach`.

### Schließen

- ✕, Mittelklick, „Tab schließen“ im Kontextmenü oder Mod+W. Fragt nur, wenn eine Datei mit Ungespeichertem ihr Feld damit wirklich verlässt (wie `felder.md`, „Zurück zum Raster und ungespeicherte Änderungen“).
- Kontextmenü eines Tabs: Tab behalten (nur loser Tab), Als Workspace speichern … (nur unbenannter Workspace-Tab), Umbenennen … (gespeicherter Workspace-Tab), In neuem Fenster öffnen (später), Andere Tabs schließen, Tab schließen.
- Der Platz geht an den Tab rechts, sonst links.

### Ansage und Tastatur

- Die Leiste ist eine `tablist` mit einem Tabstopp (Pfeiltasten, Pos1, Ende), Aktivieren mit Enter oder Leertaste (manuell, weil ein Wechsel Felder neu aufbaut). Entf schließt, Umschalt+F10 öffnet das Kontextmenü.
- Name eines Tabs für Vorleser: Titel, Art („Workspace, 3 Felder“, „loser Tab“), Status als Wort, Stelle („Tab 2 von 5“).

## Was abgelöst wird

| Bisher | Wo | Neu |
|---|---|---|
| „Keine Tabs“ | app-rahmen/01, 36, `felder.md`, `GLOSSARY.md` (Anordnung) | Tabs über dem Hauptbereich; keine Tabs in einem Feld |
| Höchstens eine Anordnung, gezeigt oder behalten (`parked`) | `main-view.ts`, `stores/view.ts` | eine Anordnung je Workspace-Tab |
| Detailansicht als eigene Betriebsart | `GLOSSARY.md`, `use-item-detail.ts` | Inhalt des losen Tabs |
| „Aktuelle Anordnung“ als eigener Eintrag | `gespeicherte-anordnungen.md`, `sidebar-workspace-rows.ts` | unbenannter Workspace-Tab |
| Workspace wechseln ersetzt die Anordnung und setzt den Verlauf zurück | `workspace-library.ts` | öffnet einen Tab oder bringt ihn nach vorn |
| Verlauf je Fenster | `stores/view-history.ts` | Verlauf je Tab |
| Cmd/Ctrl+W schließt das Fenster | `felder.md`, ADR 0025 | schließt den Tab, beim letzten das Fenster |
| Gemerkt: eine Anordnung je Ordner (`layouts.json`) | `layout-store.ts` | alle Tabs je Ordner; der alte Eintrag wird als ein Workspace-Tab gelesen |

Bleibt: eine Session nur einmal, Esc im Terminal gehört der CLI, ein Feld zeigt genau eins, der Umschalter als Bibliothek (Mod+Shift+L), Raster und Übersichten als Seiten.

## Risiken

- **Neuaufbau beim Wechsel:** Ein Workspace-Tab mit acht Terminals baut bei jedem Wechsel seine Felder neu auf. Mit `adoptIds` und den umgehängten xterms in 94 messen; ist der Wechsel spürbar langsam, die zuletzt benutzten zwei Tabs montiert lassen (eigene Entscheidung).
- **Mod+W:** Wer gewohnt ist, dass Ctrl+W das Fenster schließt, schließt jetzt einen Tab. In 98 in der echten App bestätigen lassen.
- **Ctrl+Tab unter macOS und Linux:** Fenstermanager und Terminal nutzen es teils; in 98 auf allen drei Systemen prüfen.
- **Nummern:** Tickets 91 bis 100 und ADR 0033 sind beim Schreiben frei; parallele Zweige können dieselben Nummern vergeben. Vor dem Zusammenführen prüfen.
