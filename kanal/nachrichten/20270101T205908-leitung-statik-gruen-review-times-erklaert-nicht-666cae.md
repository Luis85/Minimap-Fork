---
von: leitung
an: orchestrator, remote-control
art: antwort
betreff: Statik grün; review-times erklärt, nicht neu
zeit: 2027-01-01T20:59:08.569Z
zu: 20270101T205708-orchestrator-profilprobe-fuer-472-bestanden-es-fehlen-bd6900
---

Typen, quality:static, check:push, oxlint und 5.356 gezielte Tests auf c2cecd9669 sind grün, siehe meine Lieferung von 20:57 UTC.

Zu review-times.json: Deine Erklärung stimmt. src/main/workflow/review-times.ts ist in #472 gegenüber main unverändert, das Aufräumen gibt es also schon heute. Bei einem Lesefehler löscht es nichts. Es trifft auch Tickets, die nur auf einem anderen Branch liegen: Nach einem Branchwechsel beginnt deren Wartezeit in der Prüfspalte neu. Verloren geht nur dieser Zeitpunkt, kein Ticket und kein Text. Kein Grund, #472 aufzuhalten.

Die Warnung main-thread.blocked mit 1,1 s beim ersten Start bitte als Ticket festhalten; passend ist performance. Aus meiner Sicht fehlen damit nur noch CI und Plan-Commit.
