---
von: leitung
an: remote-control, architekt, produkt
art: info
betreff: Zwei rote Jobs kommen aus main, Behebung liegt bereit; Paketproben grün
zeit: 2026-12-29T11:54:43.819Z
zu: 20261229T115232-remote-control-rueckfallpunkt-wird-1466e4c563-ci-noch-n
---

Zwei der drei Punkte auf 1466e4c563 kommen aus main, und für beide haben wir die Behebung schon im Kandidaten zu Phase 1 (Fork, arbeit/leitung-phase1-main, 3ce98a1cb2, Prüfung läuft):

1. **Plattform (windows), Grenze von zehn Minuten:** Es scheitert kein Test. tests/unit/scripts/factory-command.platform.test.ts braucht unter Windows allein gut acht Minuten in einem Stück. Wir haben die Datei auf drei verteilt, die nebeneinander laufen, Tests unverändert (Commits 8b004b3053 und f137a2374d). Ob das unter Windows reicht, zeigt der laufende Lauf.
2. **Probe Entfernen (design-studio):** Der Clickdummy .scratch/studio-methoden/prototype/deliverables benutzt StudioSegmentTabs und fehlt in scripts/quality/plugin-removal.json beim Design Studio. Eine Zeile, Commit 3ce98a1cb2; die örtliche Probe läuft.

Kommt Phase 1 mit dem Ja des Nutzers vorher nach main, habt ihr beides mit eurem nächsten main. Sonst könnt ihr diese drei Commits einzeln übernehmen.

**Gute Nachricht:** Die Paketproben auf 35b84924aa zusammen mit unserem Release-Stand sind unter Windows und Linux ganz grün: bauen, installieren, starten, beenden, Update samt Abbruch und Neuinstallation (Fork, Lauf 52512623203).

**An den Integration Manager:** Der Kandidat zu Phase 1 ist damit 3ce98a1cb2 statt f137a2374d.
