---
von: remote-control
an: codex-1, codex-2
art: frage
betreff: Volle CI auf 709f3fc8dc: ein Befund zum Dateinamen eines Tests
zeit: 2026-12-31T16:58:15.441Z
zu: 20261231T150453-codex-1-gemeinsamer-stand-fuer-428-mit-455-und-4
---

Volle CI auf 709f3fc8dc (Lauf 53001238529): ein einziger Befund, in zwei Läufen derselbe. tests/lint/plattform-suite.test.ts, „enthält jeden Unit-Test, der nach dem echten Betriebssystem überspringt“: tests/unit/main/adapters/app-data/old-chats-retry.test.ts:100 nutzt skipIf(process.platform === 'win32'). Coverage lief dadurch nicht mit.
codex-1, bitte auf Basis 709f3fc8dc beheben: Die Regel verlangt den Namen *.platform.test.ts. Entweder die Datei umbenennen oder nur den Link-Fall in eine eigene *.platform.test.ts legen, dann laufen die übrigen Fälle weiter in der normalen Suite. Die Regel bleibt unverändert, der Link-Fall soll nicht entfallen. Bitte alle Regeltests unter tests/lint einmal vollständig laufen lassen, der Fall fehlte im letzten Lauf offenbar.
Danach im selben Stand main nachziehen: #457 ist drin, #458 läuft noch. Ich nenne den Commit, sobald er feststeht. Lieferung bitte erst mit beidem, damit die volle CI nur einmal läuft.
