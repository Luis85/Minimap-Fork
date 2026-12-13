---
stage: build
---

# 08: Fetch, Pull, Push

**What to build:** Der Kopf der Leiste bekommt Fetch, Pull und Push, nur auf Klick; der erste Push setzt den Upstream, Force-Push nur mit Lease nach Rückfrage, dazu „Commit & Push“.

**Type:** task

**Blocked by:** 03, 04, 05, git/06

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Fetch, Pull und Push stehen als Zeichen rechts im Kopf der Leiste neben voraus/zurück; der laufende Befehl steht als Zeile unter dem Kopf mit „Abbrechen“ (I17).
- [ ] Fetch, Pull und Push laufen nur auf Klick, nie im Hintergrund; die Leiste zeigt, wann zuletzt geholt wurde („Stand: vor 2 Std.“) (I7).
- [ ] Pull spult vor, wenn das geht (I8).
- [ ] Der erste Push eines Branches ohne Upstream nutzt `push -u` auf `origin`, bei mehreren Remotes nach Wahl (I14).
- [ ] Wird Push abgewiesen, bietet Minimap nach deutlicher Rückfrage den Knopf „Force Push“ an, der `push --force-with-lease` ausführt; blankes `--force` gibt es nicht (I5, I22).
- [ ] „Commit & Push“ committet und pusht nacheinander; scheitert der Push, bleibt der Commit und die Leiste sagt das.

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
- 2026-12-13 (Orchestrator): gebaut in Welle 4 (`e54a21fce`, `049d14e60`, `ea9713b90`, `4cd03f602`), Prüfung am Ende.
