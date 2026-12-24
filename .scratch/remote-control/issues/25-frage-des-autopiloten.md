# 25: Die Frage des Autopiloten am Pull Request beantworten

**What to build:** Kommt der Autopilot nicht weiter, steht seine Frage am Pull Request. Die Antwort am Handy beginnt auf diesem Rechner eine Session dazu.

**Type:** task

**Blocked by:** 17, 24

**Status:** needs-triage

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 9, 10

**Anforderungen:** A3, A4

## Abnahmekriterien

- [ ] Die Frage steht mit ihren Antworten oben am Pull Request und im Backlog unter „Braucht dich“.
  - Prüfung: standard · Komponententest · studio
- [ ] „Antworten“ beginnt eine Session, deren erste Nachricht Pull Request, Frage und Antwort enthält; „Zurück“ führt zum Pull Request.
  - Prüfung: standard · Komponententest und Test am Hauptprozess · studio
- [ ] Das Handy schreibt keinen Kommentar auf GitHub.
  - Prüfung: critical · Test am Hauptprozess · manual
- [ ] Session und Autopilot schreiben nie gleichzeitig in denselben Branch.
  - Prüfung: critical · Test am Hauptprozess · manual

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
