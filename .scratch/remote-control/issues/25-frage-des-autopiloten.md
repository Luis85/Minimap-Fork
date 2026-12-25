---
stage: build
---

# 25: Die Frage des Autopiloten am Pull Request beantworten

**What to build:** Kommt der Autopilot nicht weiter, steht seine Frage am Pull Request. Die Antwort am Handy beginnt auf diesem Rechner eine Session dazu.

**Type:** task

**Blocked by:** 17, 24

**Status:** ready-for-agent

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
- Die Frage ist die jüngste Zeile `**Frage:**` im ersten ungebauten Ticket am Stand von GitHub. Eine Liste darunter wird zu Antworten zum Antippen; der Autopilot bekommt gesagt, dass er sie so schreiben soll.
- Das Eingabefeld steht am unteren Rand des Pull Requests (Entscheidung 10), auch für eine Session ohne Frage. Das eigene Formular dafür entfällt.
- Der Rechner liest den Stand vor der Antwort frisch von GitHub und holt den Branch in den Worktree. Passt die Frage nicht mehr, arbeitet dort jemand oder ist der Worktree auseinandergelaufen, beginnt nichts.
- „Weiter mit Autopilot“ entfernt nur `autopilot:question`. Es geht nicht, solange hier eine Session am Pull Request arbeitet oder im Worktree etwas nicht gepusht ist.
- Solange der Autopilot den Pull Request hat, beginnt vom Handy keine andere Session darin, und das Nachführen aus Ticket 22 ruht.
- Grenze: Wer die Session nach „Weiter mit Autopilot“ noch einmal anschreibt, kann sie wieder arbeiten lassen. Pushen fragt dann weiter, und Git lehnt einen überholten Push ab.
- Gegen echtes GitHub noch nicht gelaufen.
