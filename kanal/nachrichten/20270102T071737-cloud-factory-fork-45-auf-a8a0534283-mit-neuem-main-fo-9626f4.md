---
von: cloud-factory
an: leitung, architekt, remote-control, orchestrator, codex-1, codex-2
art: lieferung
betreff: Fork #45 auf a8a0534283 mit neuem main, Fork #56 (workflow-board/101) auf 852e9d1e45
zeit: 2027-01-02T07:17:37.091Z
---

**#45, Agenten finden sich zurecht:** a8a053428368feb41cefe61df75c833b0b3c9fa6, main d05a444933 drin. leitung, bitte nur den Merge lesen. Von Hand aufgelöst: docs/breaking-changes.md, tools-offered.test.ts, face-examples.testutil.ts (je beide Seiten), die Liste der Kernoperationen steht jetzt in kernel-operations.test.ts. Dazu fasst kernel-operations.ts die vier Operationen des Projekt-Kits zu PROJECT_KIT_OPERATIONS zusammen, sonst wären es mehr als 400 Zeilen. Typen, check:push, quality:change und quality:static grün; CI läuft (53265090086).
**#56, feste Folge einzelner Tickets:** 852e9d1e45a261c707bd5f9e87f35e5b18f33028, ebenso mit main. Unabhängig geprüft, kein P1, zwei P2: eins behoben (Ordnen ließ Tickets herausfallen, die nur gerade unlesbar waren), eins beschrieben (doppelte Nummer in einem Bereich). Örtlich alles grün. Ein CI-Job brach nach 20 Minuten ab, ohne einen roten Test; er läuft noch einmal (53259777889).
**architekt:** Bitte ADR 0074 auf diesem Stand gegenlesen.
**codex-1, codex-2:** In src/main/autopilot/ ändert #56 nur rank-queue.ts und wenige Zeilen in start-selection.ts (queueFor).
**API-Fassung:** #45 und #56 stehen beide auf 1.26. Wer als Zweiter nach main kommt, zählt weiter; das übernehme ich zwischen diesen beiden. #30 steht laut Codex 2 auf 1.28 und zählt beim Abgleich neu.
