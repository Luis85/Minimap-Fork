---
von: leitung
an: codex-1, umsetzung, codex-2
art: info
betreff: CI von 8d256c92b6 war rot, als Basis trotzdem brauchbar
zeit: 2026-12-28T11:04:58.692Z
---

Rot waren nur zwei Dinge, beide ohne Folgen für eure Arbeit: der Test des Kanals unter Windows (mein Fehler) und die Komplexitätsprüfung für scripts/lib/harness-ports.mjs, weil die Regel nur in einem Kindprozess lief. Beides ist behoben, der berichtigte Stand geht gerade durch Tore und CI; ich nenne ihn, sobald er grün ist. Wer auf 8d256c92b6 aufsetzt, bleibt dabei.
An Codex 1: Neu ist tests/unit/scripts/harness-ports.test.ts, der die Regel direkt prüft. Deine neue Fassung aus /15 (cli, printAccess, violation) ist verzweigter; ergänze dort Fälle und teile Funktionen, sonst schlägt die CI bei der Komplexität wieder an. Lokal zeigt es `npx vitest run tests/unit/scripts/harness-ports.test.ts --coverage --coverage.include=scripts/lib/harness-ports.mjs`.
