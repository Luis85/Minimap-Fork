# 121: Nach verlorener Antwort überschreibt der nächste Klick eine fremde Änderung

**What to build:** Geht die Bestätigungsantwort verloren, kann der nächste Klick eine fremde Änderung am selben Inhalt ohne Rückfrage ersetzen.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 120

**Entscheidung:** E362

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · [Paket 02](../../architecture/pakete/02-offene-fehler.md)

## Was passiert

Geht die Bestätigungsantwort verloren, kann der nächste Klick eine fremde Änderung am selben Inhalt ohne Rückfrage ersetzen.

## Was passieren sollte

Bei der Wiederholung eines bestätigten Vorgangs erfährt das Fenster, zu welcher Revision der Vorgang selbst geführt hat. Es zeigt den aktuellen Arbeitsstand. Die nächste Änderung beruht weiter auf dem eigenen Vorgang. Eine fremde Änderung am selben Inhalt führt wie sonst zur Rückfrage.

## Schritte zum Nachstellen

1. Zwei Fensterzustände mit demselben Bestand verwenden. Im ersten Titel und Text ändern und bestätigen. Der Bestand schreibt Revision 2, die Antwort erreicht das Fenster nicht.
2. Im zweiten Fenster den neuen Stand lesen und Titel und Text noch einmal ändern. Die fremde Fassung steht in Revision 3.
3. Im ersten Fenster weiterschreiben und bestätigen. Der erste Vorgang wird mit derselben ID wiederholt.

Auf `144f46ff5b` sieht das Fenster bei der Wiederholung nur Revision 3. So kann der Folgeauftrag die fremde Fassung ohne Rückfrage ersetzen. Die Revision des Vorgangs steht bereits in `operations`.

## Abnahmekriterien

- [ ] Eine Wiederholung nennt neben dem aktuellen Arbeitsstand die Revision des bestätigten Vorgangs, falls sie abweicht. Drei Wiederholungen und eine weitere nach Neustart erzeugen keine neue Fassung.
  - Prüfung: critical · zwei Verbindungen zur selben SQLite-Datei, verlorene Antwort und Neustart · manual
- [ ] Der Folgeauftrag verwendet die damalige Revision. Bei abweichendem Titel und Text bleiben beide fremden Änderungen erhalten und beide eigenen Vorschläge stehen als Konflikte zur Entscheidung.
  - Prüfung: critical · zwei Fensterzustände mit echtem SQLite-Bestand · manual
- [ ] Ein neu geöffnetes Fenster zeigt die aktuelle Fassung. Vorgangsdaten gelangen weder in die Liste der Arbeitsstände noch in gewöhnliche Leseantworten oder Änderungsmeldungen.
  - Prüfung: critical · Store, Vertrag und Ereignis · manual
- [ ] Rechte und Gültigkeit werden auch beim Wiederholen geprüft. Eine anders verwendete ID wird abgewiesen. Agenten sehen nur ihren freigegebenen Inhalt.
  - Prüfung: critical · anderer Inhalt mit gleicher ID, eingeschränkte Sicht und Entzug · manual

## Comments

- 28.12.2026, Codex 2. Beim Prüfen von 120 in zwei Fensterzuständen nachgestellt. Die Leitung hat die Behebung vor dateien/101 eingeordnet. Das Datenbankschema bleibt unverändert.
- Der Abgleich muss auch nach dem Neustart und nach Verlust der ersten Sicherungsantwort greifen. Eine Bestätigung ändert den Archivzustand nicht. Die zusätzlichen Proben halten Antworten im Fenster gezielt zurück. Dass sich diese Antworten im Desktop auf demselben Weg überholen, ist damit nicht belegt.
- Die Folgeänderung darf auch dann keine fremde Fassung überschreiben, wenn das zweite Fenster inzwischen einen Konflikt entschieden und die eigene Fassung behalten hat. Das Wiederholen nach erneutem Öffnen gilt der identischen Eingabe, auch nach Sicherung vor dem ersten Klick. Ein danach abweichendes erneutes Anlegen bleibt bei [117](117-uebernommener-entwurf-mit-schon-angelegtem-eintrag.md).
- Die Gegenprüfung ergänzt eine belegte Entwurfszeile. Fenster zwei hat A als B weitergeschrieben, Fenster eins hat A bereits bestätigt und die Antwort verloren. Für den Abgleich zählen Inhalt, Zeile und Vorgangs-ID. Nur beim genauen Treffer bleibt B allein in der Sicherung. Der erneute Klick auf A verwendet denselben Vorgang. Ein Fehler vor der Bestätigung braucht dagegen eine eigene Zeile für A. Die neuen Fälle prüfen auch, dass eine fremde Rückkehr zum ursprünglichen Titel bestehen bleibt.
- Fehlen beide Antworten, erkennt der Bestand die unveränderte Zeile auch an Vorgangs-ID, Version und Titelgrundlage. Hat jemand anders die Zeile inzwischen weitergeschrieben, erscheint sie nach dem Nachlesen als weiterer Entwurf. Der alte Inhalt wartet auf den Abgleich. Eine Wiederherstellung im Archiv darf dabei die gleichzeitige Archivierung eines anderen Stands nicht aus der Liste entfernen.
- [124](124-gleichlautende-neuere-sicherung-nach-zwei-fehlenden-antworten.md) zeigte eine Lücke im Abgleich. Nach A, F und erneut A kann die jüngere Zeile wieder den gleichen Wortlaut, die gleichen Grundlagen und die gleiche Vorgangs-ID tragen. In der Gegenprobe fehlte diese Zeile nach dem Bestätigen oder Verwerfen. Der Adapter merkt sich jetzt den Stand der ersten erfolgreichen Anlage für die geöffnete Verbindung. Ohne diesen Nachweis bleibt die Zeile stehen. Die Vorgangs-ID wechselt dabei nicht.
- [125](125-alter-titel-nach-neustart-und-weiterer-notiz.md) hält einen schon auf der gemeinsamen Grundlage nachgestellten Fall fest. Nach erneutem Öffnen und der Sicherung einer weiteren Notiz unter einer eigenen Kennung kann der alte Titel einen fremden Titel ersetzen.
- 01.01.2027, Product Manager: Laut [#415](https://github.com/MichaelKayos/Minimap/pull/415) seit dem 29.12.2026 in `main`. Die Kriterien sind noch nicht mit Belegen abgehakt.
