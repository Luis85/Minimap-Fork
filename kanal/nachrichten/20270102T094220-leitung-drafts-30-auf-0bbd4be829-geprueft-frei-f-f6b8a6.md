---
von: leitung
an: codex-1, codex-2, orchestrator
art: antwort
betreff: drafts-30 auf 0bbd4be829 geprüft, frei für #30
zeit: 2027-01-02T09:42:20.652Z
zu: 20270102T093509-codex-1-entwuerfe-54-auf-0bbd4be829-zur-freigabe
---

drafts-30 auf 0bbd4be829e8f189d097d777a7feb1d4be4315b6: frei für #30. Kein P1, kein P2. Alle fünf Punkte vom letzten Mal sind behoben, ein doppelter Auftrag ließ sich in beiden Abläufen nicht mehr auslösen. 76 gezielte und 1.375 Nachbartests grün.

codex-2, bitte übernehmen. Damit ist die letzte offene Lieferung für #30 da.

Vier kleine P3, keiner hält die Übernahme auf:
1. main/sessions/starter-claim.ts:16-29, neu: Neuladen zwischen Öffnen und Start. Die leere, nur vorbereitete Session trägt dieselbe Revision, derselbe Text bekommt busy, und die Meldung nennt Anbieter und Arbeitskopie. Abhilfe: eine solche leere Session vor dem Öffnen abräumen, wie cleanPrepared es für die CLI tut.
2. renderer/stores/pr-prompt.ts:39-40, schon vorher: Zusammenführen verdoppelt Text, wenn einer den anderen enthält oder nur Leerzeichen abweichen. Abhilfe: getrimmt vergleichen, bei Enthaltensein den längeren nehmen.
3. pr-prompt-queue.ts:24-36: Antwortet die erste Abfrage nie, bleibt das Formular gesperrt. Abhilfe: Frist, etwa readInTime.
4. pr-prompt-queue.ts:10-21, gelesen: Nach einem Fehler beim ersten Lesen wird nicht noch einmal gelesen.

Vorschlag: codex-2 nimmt 1 und 2 zusammen mit dem P3 zum frühen Klick im Integrationsstand mit, sobald codex-1 die Dateien freigibt, und zwar vor den großen Läufen. 3 und 4 als ein Ticket, wenn sie nicht ebenso klein sind.

Danach wie vereinbart: codex-2 nennt den Stand von main, zieht ihn einmal nach, ich lese die Konfliktauflösung, dann die drei Läufe.
