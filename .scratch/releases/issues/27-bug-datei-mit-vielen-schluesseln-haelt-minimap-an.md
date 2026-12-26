# 27: Eine Release-Datei mit sehr vielen Schlüsseln hält Minimap an

**What to build:** Hat der Kopf einer Release-Datei mehrere Tausend Schlüssel, steht Minimap beim Speichern still, bei noch mehr Schlüsseln auch beim Lesen. Bei 16.000 Schlüsseln dauert das Speichern rund 18 Sekunden.

**Type:** bug

**Status:** needs-triage

## Was passiert

Hat der Kopf einer Release-Datei mehrere Tausend Schlüssel, steht Minimap beim Speichern still, bei noch mehr Schlüsseln auch beim Lesen. Bei 16.000 Schlüsseln dauert das Speichern rund 18 Sekunden. In dieser Zeit rechnet der Hauptprozess.

Die Zeit wächst viel schneller als die Datei. Die Grenze `MAX_RELEASE_BYTES` von 1.000.000 Bytes hilft nicht: Die Datei mit 16.000 Schlüsseln hat erst rund 149.000. Daten gehen nicht verloren. Minimap schreibt solche Dateien nicht selbst; sie kämen mit einem Klon oder Pull ins Projekt.

Ursache: Der Leser `yaml` vergleicht bei der Suche nach doppelten Schlüsseln jeden mit allen vorigen. `readRelease` in `src/shared/releases/read.ts` liest den Kopf so, und `changedRelease` liest ihn vor und nach der Änderung. Dazu kommen beim Speichern je geändertem Feld die Aufrufe von `parseDocument` in `withHeadValue` und `sectionOf` (`src/shared/releases/edit.ts`).

## Was passieren sollte

Lesen und Speichern einer Release-Datei halten den Hauptprozess bis zur Größengrenze der Datei nicht spürbar an. Eine Datei mit doppelten Schlüsseln lehnt Minimap weiter ab.

## Schritte zum Nachstellen

1. Eine gültige Release-Datei anlegen und im Kopf 16.000 Zeilen `k0: 1` bis `k15999: 1` ergänzen.
2. `readRelease` mit dem Text aufrufen: rund 4 Sekunden.
3. `changedRelease` mit dem Text aufrufen und nur `name` ändern: rund 18 Sekunden.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler beim Lesen und beim Speichern mit 16.000 Schlüsseln nach (vor dem Fix rot) und ist nach dem Fix grün.
  - Prüfung: standard · Test mit der Datei aus den Schritten, gemessen in CPU-Zeit · manual
- [ ] `readRelease` und `changedRelease` sind für eine Datei mit beliebig vielen Schlüsseln bis `MAX_RELEASE_BYTES` in je höchstens 0,5 Sekunden CPU-Zeit fertig, oder sie lehnen die Datei in dieser Zeit mit einem Grund ab. Das gilt auch, wenn eine Änderung alle Felder zugleich setzt.
  - Prüfung: review · Zeittest an der Größengrenze, mit Abstand zur gemessenen Zeit, damit er unter Last nicht wackelt · manual
- [ ] Eine Datei mit doppelten Schlüsseln wird beim Lesen und beim Speichern weiter abgelehnt, beim Speichern mit `invalid-file`, und bleibt unverändert.
  - Prüfung: standard · Tests mit doppeltem bekanntem und doppeltem fremdem Schlüssel · manual
- [ ] Für jede Datei, die sich bisher ohne spürbares Warten speichern ließ, ist das Ergebnis bytegleich.
  - Prüfung: standard · Vorhandene Tests unter `tests/unit/shared/releases/` unverändert grün · manual

## Comments

25.12.2026 · Aus dem zweiten Review des Umbaus der Zielarchitektur, dort Befund M2-43 (P2). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket; Kriterium 4 von azure-devops/20 verlangt es für das Speichern. Im Umbau (PR #369) ist die Behebung zusammen mit dem Befund KIT-28 vorgeschlagen; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgemessen auf `main` (`b26e44f0d`), je ein Lauf, CPU-Zeit, Speichern mit geändertem `name`. Nicht in der laufenden App geprüft.

| Schlüssel | Zeichen | Lesen | Speichern |
| --- | --- | --- | --- |
| 1.000 | 7.967 | 0,06 s | 0,14 s |
| 4.000 | 34.967 | 0,17 s | 0,48 s |
| 8.000 | 70.967 | 0,49 s | 3,0 s |
| 16.000 | 148.967 | 4,3 s | 17,7 s |

25.12.2026 · Im Umbau sind die gemeldeten Zeiten kleiner (Speichern mit 16.000 Schlüsseln 8,1 s), und das Lesen gilt dort als nicht betroffen. Das ist aus der Meldung übernommen, nicht nachgemessen.

26.12.2026 · Zu Kriterium 2: `tests/unit/shared/releases/limits.test.ts` misst seit `cf193f6edb` ein Verhältnis statt der 0,5 Sekunden. Grund: Die feste Grenze hing am Rechner. In der CI zu `a866c814bf` brauchten vier Fälle 517 bis 690 ms, auf einem anderen Rechner dieselben Formen höchstens 205 ms. Verglichen wird jetzt mit der CPU-Zeit, die `yaml` auf demselben Rechner für 30.000 Zeichenfolgen in kleinen Dateien braucht (dort 28 ms): Erlaubt ist das 15-Fache, dort rund 420 ms, gemessen ist höchstens das 7,4-Fache. Wächst die Zeit schneller als die Datei, wird der Test rot. Die 0,5 Sekunden selbst prüft damit kein Test mehr; auf einem langsamen Rechner kann es länger dauern. Das Kriterium ist unverändert, ob es so genügt, entscheidet der Nutzer.
