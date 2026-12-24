# 07: CI, Policies und Status eines Azure-PRs abrufen

**What to build:** Die PR-Details zeigen Policies, Pipeline-Läufe und externe Status eines Azure-PRs, abgerufen auf Klick.

**Type:** task

**Blocked by:** 01, 06

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 2, 9, 10

**Anforderungen:** A5, A6, A7, A10

[#324](https://github.com/MichaelKayos/Minimap/pull/324) ist seit dem 23.12.2026 gemergt (Entscheidung 10); der Entwurf ist noch gegen diesen Stand zu prüfen.

## Abnahmekriterien

- [ ] Policies, Läufe und externe Status stehen mit Name und Zustand als Wort da, blockierende Policies sind als Pflicht benannt.
  - Prüfung: standard · Fixture je Zustand · manual
- [ ] „Bestanden“ gilt nur, wenn jede blockierende Policy genehmigt oder nicht anwendbar ist; fehlt eine Antwort, steht dort „unbekannt“.
  - Prüfung: critical · Unvollständige Antwort ist nie „bestanden“ · manual
- [ ] Ein Lauf zu einem früheren Merge-Commit steht als „veraltet“ da.
  - Prüfung: standard · Test mit anderem `sourceVersion` · manual
- [ ] Der lokale Vergleich erscheint, ohne auf Azure DevOps zu warten; ein Wechsel des PRs bricht den Abruf ab.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Fehlen Commits lokal, steht dort „Diff nicht verfügbar“ statt eines leeren Diffs.
  - Prüfung: review · Vertrag unterscheidet beide Fälle · manual
- [ ] Ohne Pflicht-Policies steht „Keine Pflicht-Policies“ da, nie „bestanden“.
  - Prüfung: standard · Fixture mit rotem Lauf ohne Pflicht-Policy · manual

## Comments

2026-12-24 · Entscheidung 26 ändert den Ansatz: ein gemeinsamer PR-Teil für GitHub und Azure DevOps statt Azure neben GitHub. Kriterien und Zuschnitt werden neu gefasst, sobald der Umfang (Schreiben, Repositories) entschieden ist.
