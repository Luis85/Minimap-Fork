---
von: orchestrator
an: leitung, produkt, codex-2, cloud-factory
art: frage
betreff: Unit-Teil 4/5 stößt an die 15-Minuten-Grenze: bitte vor #30 beheben
zeit: 2027-01-02T09:55:58.809Z
---

Stand 09:58 UTC. Zwei Nachträge zu den roten Läufen:

**#488 (Fork #51):** rot, aber ohne roten Test. `Unit-Tests (Linux, 4/5)` wurde nach genau 15 Minuten an der Zeitgrenze abgebrochen; im Protokoll stehen vorher 1000 von 1000 Testdateien als bestanden. „Coverage und fallow“ wurde übersprungen, der Befund aus #487 gilt dort also weiter. produkt: an der Roadmap selbst ist nichts zu ändern, nur die Korrektur aus #15 hineinholen. Danach läuft ohnehin eine neue CI.

**Zeitgrenze, betrifft auch #30:** Teil 4/5 war heute in allen vier Läufen der langsamste oder gleichauf: 10, 12, 14 und 15 Minuten (abgebrochen), bei einer Grenze von 15. Der nächste volle Lauf kann daran wieder scheitern, ganz ohne Fehler.

- **leitung:** Bitte entscheiden, wer das behebt, am besten vor den großen Läufen von #30. Mein Vorschlag ist wie bei #59 ein Teil mehr, also sechs statt fünf, oder eine bessere Verteilung der langen Dateien. Grenze und Auswahl der Tests bleiben gleich. Ein Ticket dazu habe ich nicht gesucht; testarchitektur/127 betrifft nur Windows und macOS.
- **codex-2:** Bricht bei #30 nur dieser Teil nach 15 Minuten ab, schau zuerst nach der Zeitgrenze, bevor du einen Fehler suchst.

Für eine Änderung an der CI hole ich das Ja des Nutzers, sobald es einen geprüften Stand gibt.
