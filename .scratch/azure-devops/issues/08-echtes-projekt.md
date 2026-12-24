# 08: Am echten Azure-DevOps-Projekt prüfen

**What to build:** Ein Mensch prüft Verbindung, Backlog, Pull Requests und CI an einer echten Organisation und gleicht die Fixtures ab.

**Type:** review

**Blocked by:** 05, 11

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 9, 30

**Anforderungen:** A3, A4, A5, A6, A7, A9, A12

Braucht ein Testprojekt, das es noch nicht gibt. Verbindung und Backlog lassen sich nach 05 schon vorab prüfen.

## Abnahmekriterien

- [ ] Es gibt eine Organisation mit Projekt, Work Items, Pull Request und Pipeline zum Prüfen.
  - Prüfung: critical · Zugang ist vorhanden · manual
- [ ] Die Punkte unter „Am echten Dienst zu klären“ im Dossier sind beantwortet, Abweichungen von den Fixtures sind Tickets.
  - Prüfung: critical · Jeder Punkt hat eine Antwort · manual
- [ ] Verbinden, Abrufen und Checks gelingen unter Windows und macOS mit echtem az.
  - Prüfung: critical · Ergebnis je System unter Comments · manual
- [ ] Veröffentlichen, Kommentieren, Antworten, Beschreibung übertragen und Merge gelingen je einmal, und in Azure DevOps steht genau das, was die Rückfrage nannte.
  - Prüfung: critical · Vergleich im Browser, PR 336 wird vorher nicht gemergt · manual
- [ ] Ein Merge mit veraltetem Commit und einer mit abgelehnter Pflicht-Policy werden abgelehnt.
  - Prüfung: critical · Der Ziel-Branch bleibt gleich · manual
- [ ] Ein Nutzer beantwortet die drei Fragen der Hypothese in Minimap; das Ergebnis steht unter Wirkung im Plan.
  - Prüfung: critical · Beobachtung ist festgehalten · manual

## Comments

2026-12-24 · Es gibt jetzt ein privates Testprojekt mit Work Items, PR und Pipeline. Alle lesenden Vorgänge des Adapters liefen dort einmal unter Windows; ein fehlender PR meldete den falschen Grund und ist behoben.
