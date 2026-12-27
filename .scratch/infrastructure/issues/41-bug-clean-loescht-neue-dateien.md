# 41: `npm run clean -- --apply` löscht neue Dateien in alten Ordnern

**What to build:** Schreibt jemand in einen Unterordner von `artifacts/tmp/`, dessen oberster Ordner älter als 14 Tage ist, löscht `npm run clean -- --apply` auch die gerade geschriebene Datei.

**Type:** bug

**Status:** needs-triage

## Was passiert

Schreibt jemand in einen Unterordner von `artifacts/tmp/`, dessen oberster Ordner älter als 14 Tage ist, löscht `npm run clean -- --apply` auch die gerade geschriebene Datei. Dasselbe gilt unter `artifacts/logs/` und `artifacts/ci/`. Die Anzeige ohne `--apply` nennt den Ordner mit dem alten Datum und sagt nichts von der neuen Datei.

Ursache: `entriesOf` in `scripts/lib/generated-files.mjs` nimmt für jeden Eintrag dessen eigenes Änderungsdatum. Ein Ordner ändert sein Datum nur, wenn direkt in ihm etwas entsteht, verschwindet oder umbenannt wird, nicht wenn sich tiefer etwas ändert oder eine vorhandene Datei neuen Inhalt bekommt.

Betroffen sind nur erzeugte Dateien, die Git nicht kennt. Zurückholen lassen sie sich darum nicht.

## Was passieren sollte

Ein Eintrag gilt erst als alt, wenn alles darin alt ist. Die Anzeige nennt dieses Datum.

## Schritte zum Nachstellen

1. `mkdir -p artifacts/tmp/lauf/teil`, darin eine Datei `ergebnis.txt` anlegen.
2. Den oberen Ordner altern lassen: `touch -d '20 days ago' artifacts/tmp/lauf`.
3. `npm run clean` nennt `artifacts/tmp/lauf` als alt, `npm run clean -- --apply` löscht ihn samt der neuen Datei.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test mit echten Dateien in einem Wegwerfordner · manual
- [ ] Unter `artifacts/tmp`, `logs`, `ci` und `e2e` bleibt ein Eintrag, solange irgendeine Datei oder ein Ordner darin jünger ist als die Frist seines Orts, auch wenn die Datei nur neuen Inhalt bekam. Verknüpfungen werden nicht verfolgt.
  - Prüfung: review · Test je Ort mit neuer Datei tief im Ordner, geänderter Datei und Verknüpfung auf einen jungen Ordner außerhalb · manual
- [ ] Lässt sich ein Teil eines Eintrags nicht lesen, gilt der Eintrag nicht als alt, und die Ausgabe nennt ihn.
  - Prüfung: standard · Test mit einem unlesbaren Unterordner, wo das System es zulässt · manual
- [ ] Ganz alte Einträge löscht der Befehl wie bisher, und E2E-Läufe räumen weiter bis auf die letzten zehn auf.
  - Prüfung: standard · Vorhandene Tests in `tests/unit/scripts/generated-files.test.ts` unverändert grün · manual

## Comments

25.12.2026 · Aus der Freigabeprüfung des App-Rahmens (PR #357), dort Befund REL-136 (P2). Der Fehler kam mit #381 (infrastructure/40) nach `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Er gehört weder zum App-Rahmen noch zum Umbau und wird dort nicht behoben. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) mit den Schritten oben, unter `artifacts/tmp`: Die Datei von heute war gelöscht. Für `logs`, `ci` und `e2e` nur am Code gelesen; dort gilt dieselbe Funktion.
