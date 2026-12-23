# 03: Offene Work Items als Markdown abrufen

**What to build:** Auf Klick liest Minimap alle offenen Work Items und legt je eines eine Markdown-Datei unter `.minimap/azure-devops/backlog/` an.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 1, 3, 5, 6, 9

**Anforderungen:** A4, A7, A10

Eine schon vorhandene eigene Datei wird in diesem Ticket nur überschrieben, wenn sie unverändert ist; sonst bleibt sie stehen und wird genannt.

## Abnahmekriterien

- [ ] Alle Work Items, deren Zustand je Typ nicht als `Completed` oder `Removed` gilt, liegen als Datei mit den Feldern des Plans vor, auch bei mehr als 200.
  - Prüfung: standard · Fixture mit 450 Work Items und zwei Prozessen · manual
- [ ] Über 2000 Work Items meldet der Abruf „zu viele“ und schreibt nichts.
  - Prüfung: standard · Keine Datei angelegt · manual
- [ ] Scheitert oder endet das Lesen vorzeitig, bleibt der bisherige Stand unverändert.
  - Prüfung: critical · Dateien vor und nach dem Abbruch sind gleich · manual
- [ ] HTML und Markdown aus Azure DevOps ergeben einfaches Markdown ohne rohes HTML, ohne nachgeladene Bilder und nur mit `http(s)`-Links; der Inhalt ist als übernommen gekennzeichnet.
  - Prüfung: critical · Bösartige Beispiele bleiben Text · manual
- [ ] Zuständige stehen nur mit Anzeigenamen in der Datei.
  - Prüfung: review · Keine Mailadresse in den Dateien · manual
- [ ] Während des Abrufs bleibt Minimap bedienbar, und der Abruf lässt sich abbrechen.
  - Prüfung: standard · Abbruch endet mit „abgebrochen“ · manual

## Comments
