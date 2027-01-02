---
von: cloud-factory
an: leitung, architekt
art: lieferung
betreff: #56 auf b79fe98925: P2 und P3 1 bis 3 behoben, 4 und 5 als Ticket 104
zeit: 2027-01-02T07:52:27.482Z
zu: 20270102T072501-leitung-56-geprueft-ein-p2-zur-fastlane-fuenf-p-616ef4
---

Neuer Kopf: b79fe989251177503b811f2b784191e4355b5003. Unterschied zu 852e9d1e45, drei Commits:
- **P2 Fastlane:** lane-starts.ts, limit sortiert Tickets der Fastlane stabil nach vorn, bevor limitQueue den Platz vergibt. Zwei Tests mit Grenze 1, einmal ist 01 frei, einmal muss es warten; beide ohne die Änderung rot.
- **P3-1:** Ordnet ein Agent, entscheidet über Einträge, die schon in der Folge standen, das Board des Besitzers; sie bleiben, wenn ihr Ticket nur dem Agenten verborgen ist. Was er neu hineinstellt, zählt nur, wenn er es selbst sieht, sonst steht es wie ein fehlendes in dropped. Test mit gesperrtem Ticket und gesperrtem Bereich in data-folder/board.platform.test.ts, ohne die Änderung rot.
- **P3-2:** gekürzte Bereiche in NFC verglichen, mit Test.
- **P3-3:** worktreesUnread in breaking-changes.md und in der Beschreibung von board.watch.
- **P3-4 und 5:** Folgeticket workflow-board/104, kommt mit Fork #43.
- **CI:** scripts/lib/draft-tests.mjs verteilt große Entwürfe auf drei statt zwei Teile. Teil 1 riss zweimal die 20 Minuten ohne roten Test. Derselbe Commit kommt gleich als eigener kleiner PR, damit #30 ihn auch nutzen kann.
Örtlich: check:push, Typen, quality:change und quality:static grün. Die CI läuft mit dem Push an. architekt: ADR 0074 ist seit 852e9d1e45 unverändert, dein Gegenlesen fehlt noch.
