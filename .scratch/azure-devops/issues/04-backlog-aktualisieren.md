---
stage: build
---

# 04: Backlog erneut abrufen, ohne eigene Änderungen zu verlieren

**What to build:** Ein erneuter Abruf aktualisiert das Abbild, entfernt erledigte Work Items und fragt vor von Hand geänderten Dateien nach.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 3, 6

**Anforderungen:** A4, A10

## Abnahmekriterien

- [ ] Ein Abruf ohne Änderungen in Azure DevOps ändert keine Datei im Repository.
  - Prüfung: standard · `git status` bleibt leer · manual
- [ ] Entfernt werden nur Dateien von Work Items, die Azure DevOps als `Completed` oder `Removed` meldet, und erst nach vollständigem Lesen; nicht mehr sichtbare bleiben und werden genannt.
  - Prüfung: critical · Kein Entfernen nach einem Fehler, bei 0 Treffern ohne ausdrückliche Meldung je Work Item oder bei fehlendem Leserecht · manual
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
- [ ] Die Rückfrage zu geänderten Dateien entspricht dem Clickdummy.
  - Prüfung: review · Abgleich mit `#ueberschreiben` · manual
- [ ] Nach „Behalten“ fragt ein Abruf zu derselben Datei erst wieder, wenn sich das Work Item in Azure DevOps geändert hat oder dort erledigt wurde (Entscheidung 23).
  - Prüfung: critical · Datei bleibt ohne Frage unverändert; neue Revision fragt wieder · manual

## Comments

2026-12-23 · Gebaut in `8e2a2a921` bis `65a73d0b9`, Prüfung am Ende des Laufs. Lokal: Typen, `quality:change`, Probe „Entfernen“ und die erweiterte Journey (Job 07, mit az-Ersatz) grün. `check:fast` rot durch einen fremden Hook-Timeout (`plugin-area.test.ts`), allein grün. 18 Schutzstellen einzeln ausgebaut, um die Tests zu prüfen. Am echten Dienst ungeprüft: die Antwort mit `errorPolicy: omit`.

2026-12-23 · Entscheidung 23 gebaut in `db6cdd219`.
