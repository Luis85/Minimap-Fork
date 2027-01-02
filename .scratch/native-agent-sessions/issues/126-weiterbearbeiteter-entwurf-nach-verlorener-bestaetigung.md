# 126: Nach verlorener Bestätigung überschreibt der Entwurf einen Titel oder blockiert weitere Notizen

**What to build:** Nach dem Neustart soll das Fenster erkennen, welche Teile eines weiterbearbeiteten Entwurfs bereits bestätigt sind. Neue Notizen müssen sich speichern lassen, ohne fremde Änderungen zurückzusetzen.

**Type:** bug

**Status:** needs-triage

**Priorität:** P2 · Altbestand · nach 0.1.0

## Was passiert

Bleibt die Antwort auf eine erfolgreiche Bestätigung aus, kann die Sicherung den schon ausgeführten Auftrag noch enthalten. Bei einer weiteren Eingabe bekommt der Entwurf eine neue Vorgangs-ID. Nach dem Neustart fehlt die Zuordnung zur früheren Bestätigung. In einem Fall überschreibt eine Notiz einen fremden Titel. Im anderen lässt sich der Entwurf überhaupt nicht mehr bestätigen.

## Was passieren sollte

Bereits bestätigte Änderungen wirken nur einmal. Das Fenster übernimmt die neuen Notizen und erhält die inzwischen bestätigten fremden Änderungen. Hat der Nutzer denselben Titel oder Eintrag selbst weiterbearbeitet, kann er über abweichende Fassungen entscheiden.

## Schritte zum Nachstellen

### Notiz vor dem Neustart

1. Einen Arbeitsstand mit Titel S in Revision 1 anlegen. Den Titel A sichern und bestätigen. SQLite schreibt A in Revision 2. Nur die Antwort auf die Bestätigung unterdrücken.
2. Noch im selben Fenster die Notiz X hinzufügen und die Sicherung abwarten. Der Entwurf hat jetzt eine neue Vorgangs-ID.
3. In einem anderen Vorgang den Titel wieder auf S setzen und als Revision 3 bestätigen.
4. Die App neu starten, den Entwurf öffnen und bestätigen, ohne den Titel anzufassen. A ersetzt S ohne Konflikt.

### Geänderter Text der ersten Notiz

1. Die neue Notiz X sichern und bestätigen. Die Antwort nach dem Schreiben unterdrücken und die Sicherung abwarten.
2. In einem anderen Fenster den Text von X ändern und bestätigen.
3. Die App neu starten, den Entwurf öffnen und eine weitere Notiz Y hinzufügen.
4. Bestätigen und den Klick wiederholen. Jeder Versuch endet mit `invalid`. Y bleibt nur im Entwurf.

## Abnahmekriterien

- [ ] Eine vor dem Neustart hinzugefügte Notiz X kommt genau einmal an. Der Titel bleibt S. Eine Wiederholung erzeugt keine weitere Revision.
  - Prüfung: critical · Erster Ablauf mit den Fenster-Stores und SQLite, vor der Korrektur rot, danach grün · manual
- [ ] Nach einer fremden Änderung an X lässt sich Y bestätigen. Der fremde Text von X bleibt erhalten, X wird nicht doppelt angelegt und der Vorgang endet nicht mit `invalid`.
  - Prüfung: critical · Zweiter Ablauf mit den Fenster-Stores und SQLite, einschließlich erneutem Klick · manual
- [ ] Eine bewusste eigene Änderung an einem inzwischen fremd geänderten Titel oder Eintrag bleibt zur Entscheidung erhalten. Ältere Sicherungen ohne zusätzliche Angaben lassen sich weiterhin öffnen.
  - Prüfung: review · Beide Varianten mit abweichender eigener Eingabe und einem Bestand aus 0.1.0 prüfen · manual

## Comments

- 29.12.2026 · Nachprüfung der Leitung auf `55b716003a`. Anders als in [125](125-alter-titel-nach-neustart-und-weiterer-notiz.md) kommt X im ersten Fall bereits vor dem Neustart hinzu. In `src/main/adapters/sqlite/work-context-rows.ts:184` fehlt deshalb der exakte Treffer für `confirmedTitleAt`. Im zweiten Fall weist `src/shared/work-contexts/merge.ts:56` das erneute Anlegen mit abweichendem Text ab. Siehe auch [117](117-uebernommener-entwurf-mit-schon-angelegtem-eintrag.md).
- Vorschlag aus der Prüfung: Beim Weiterbearbeiten nach ausstehender Antwort die vorige Vorgangs-ID am Entwurf behalten, damit sich die frühere Bestätigung nach dem Neustart zuordnen lässt. Die zusätzliche Angabe im Speicherformat ist erst nach 0.1.0 vorgesehen.

- 29.12.2026 · Codex 2, eingetragen von der Leitung. Verdacht aus oberflaechen-architektur/85 K3 auf `a68c3067a3`, nach 0.1.0 prüfen. Bei stehender Uhr kann nach Löschung und Wiederanlage derselben Entwurfs-ID ohne bekannten Sicherungsstand der Wert `saved` erneut gleich sein. `work-context-drafts.test.ts` belegt die Gleichheit bei identischem Inhalt in 121. `discardDraft` in `src/main/adapters/sqlite/work-context-writes.ts` vergleicht Kontext, ID und `saved`. Ein alter Löschauftrag könnte so auch eine anderslautende Wiederanlage löschen. Denkbarer Weg sind eine fehlende erste Sicherungsantwort und zwischenzeitliches Verwerfen in einem anderen Fenster. Die normale Neuanlage vergibt eine frische ID. Für abweichenden Inhalt und den Weg durch die Oberfläche liegt noch kein Lauf vor. Gegenprobe mit alter Löschentscheidung, geänderter Wiederanlage und stehender oder zurückgestellter Uhr vorsehen.
