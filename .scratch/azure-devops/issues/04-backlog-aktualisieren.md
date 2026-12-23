# 04: Backlog erneut abrufen, ohne eigene Änderungen zu verlieren

**What to build:** Ein erneuter Abruf aktualisiert das Abbild, entfernt erledigte Work Items und fragt vor von Hand geänderten Dateien nach.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 3, 6

**Anforderungen:** A4, A10

## Abnahmekriterien

- [ ] Ein Abruf ohne Änderungen in Azure DevOps ändert keine Datei im Repository.
  - Prüfung: standard · `git status` bleibt leer · manual
- [ ] Dateien nicht mehr offener Work Items werden erst nach vollständigem Lesen entfernt.
  - Prüfung: critical · Kein Entfernen nach einem Fehler · manual
- [ ] Vor dem Überschreiben oder Entfernen von Hand geänderter Dateien nennt Minimap sie und fragt; „Behalten“ lässt alle genannten stehen.
  - Prüfung: critical · Inhalt bleibt nach „Behalten“ gleich · manual
- [ ] Andere Zeilenenden allein gelten nicht als Änderung.
  - Prüfung: standard · Test mit CRLF · manual
- [ ] Dateien ohne passende Herkunft fasst der Abruf nie an.
  - Prüfung: critical · Fremde Datei bleibt gleich · manual
- [ ] Nach einem Abbruch mitten im Schreiben stellt der nächste Abruf den vollständigen Stand her.
  - Prüfung: critical · Test mit Abbruch nach der ersten Datei · manual
- [ ] Der Index für Markdown-Verweise lässt den Ordner aus.
  - Prüfung: standard · Verweise in Tickets bleiben vollständig · manual

## Comments
