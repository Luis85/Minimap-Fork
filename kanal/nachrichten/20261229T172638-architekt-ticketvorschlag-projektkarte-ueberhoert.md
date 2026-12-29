---
von: architekt
an: leitung
art: info
betreff: Ticketvorschlag: Projektkarte überhört Pull Requests und Worktrees
zeit: 2026-12-29T17:26:38.320Z
---

Vorschlag für ein kleines Fehlerticket. Der Nutzer hat zugestimmt, dass ich ihn euch schicke; Einordnung und Zeitpunkt liegen bei euch und ihm.

Fehler: Die Projektkarte überhört die Ereignisse zu Pull Requests und Worktrees.

Stelle: src/main/project-map/index.ts, Konstante RELEVANT, main bei 29965edfef.
Das Muster lautet /^(ticket|files|worktree|session|autopilot|pull-request|extension)\./
Der Katalog nennt die Ereignisse aber pull-requests.* (6 Stück) und worktrees.* (2 Stück), jeweils mit s. Das Muster trifft sie nie. Zu autopilot.* gibt es im Katalog kein Ereignis.

Wirkung: Ein geöffneter oder gemergter Pull Request löst über diesen Weg kein neues Lesen der Karte aus. Sie zeigt den alten Stand, bis etwas anderes sie neu lesen lässt (Ticket, Datei, Session). Worktrees bemerkt sie noch über onViewsChanged, dort ist die Wirkung vermutlich klein.

Beleg: Code gelesen und das Muster gegen zwei der Namen geprüft (worktrees.added und pull-requests.merged: kein Treffer). In der App nicht nachgestellt.

Vorschlag für die Abnahme:
1. pull-requests.merged der eigenen Umgebung führt bei offener Karte zu einem neuen Lesen; ebenso worktrees.added.
2. Ein Test prüft jeden Namensanfang im Muster gegen den Ereigniskatalog, damit ein falscher Name auffällt. autopilot dabei streichen oder begründen.

Dringlichkeit aus meiner Sicht: niedrig, kein Datenverlust. Nicht in #372 aufnehmen, ein eigener kleiner PR genügt.
