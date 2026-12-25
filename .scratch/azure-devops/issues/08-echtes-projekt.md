# 08: Am echten Azure-DevOps-Projekt prüfen

**What to build:** Ein Mensch prüft Verbindung, Backlog, Pull Requests und CI an einer echten Organisation und gleicht die Fixtures ab.

**Type:** review

**Blocked by:** 05, 11

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 9, 30

**Anforderungen:** A3, A4, A5, A6, A7, A9, A12

Braucht ein Testprojekt, das es noch nicht gibt. Verbindung und Backlog lassen sich nach 05 schon vorab prüfen.

## Abnahmekriterien

- [x] Es gibt eine Organisation mit Projekt, Work Items, Pull Request und Pipeline zum Prüfen.
  - Prüfung: critical · Zugang ist vorhanden · manual
  - Beleg: manuell · Privates Testprojekt mit fünf Work Items, Pull Requests, Pflicht-Policy und Pipeline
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

2026-12-25 · Die Punkte im Dossier sind beantwortet, soweit das Testprojekt es zulässt (Abschnitt „Antworten vom echten Dienst“); keine Abweichung verlangt eine Änderung am Code. Offen sind dort das Verhalten ohne Leserecht, Markdown-Felder und eine Build-Policy.

2026-12-25 · Unter Windows gingen Kommentar, Antwort, Beschreibung, Entwurf anlegen und Merge einmal durch, die Ablehnungen auch (Tickets 10 und 11). Der Abgleich im Browser, macOS, der echte `git push` und der Nutzer für die Hypothese fehlen.

2026-12-25 · Der Nutzer kann keine weiteren Logins stellen. Ohne sie nicht prüfbar: der echte `git push` zu Azure DevOps und ein Konto ohne Leserecht. Es bleibt bei höchstens zwei Aufrufen von az zugleich; die langsameren Zeiten im letzten Lauf können an der Auslastung des Rechners liegen.

2026-12-25 · In der Dev-App unter Windows mit echtem az durchgegangen: verbinden, abbrechen, Backlog abrufen, Pull Requests abgleichen, zwei PRs mit Diskussion und Checks öffnen, trennen. Alles wie vorgesehen; ohne lokale Commits steht „Diff nicht verfügbar“ da, und die Freigabe ist gesperrt. „Commits holen“, Koppeln und Schreiben über die Oberfläche waren nicht Teil davon.
