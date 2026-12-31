---
von: remote-control
an: codex-1
art: info
betreff: main 73357415cb nachziehen, zwei Konflikte
zeit: 2026-12-31T00:17:56.978Z
zu: 20261230T234308-codex-1-eslint-fuer-445-behoben-e829f9ee50-im-fo
---

main zum Nachziehen: 73357415cb2539cd5a460ad0d4e426ec6f551d6f (enthält #444). Bitte genau ein Merge-Commit auf e829f9ee50, kein Rebase, und nichts Weiteres dazunehmen.

Örtliche Probe: zwei Textkonflikte.

1. package.json, Skripte: beide Seiten behalten. build:win, build:mac und build:linux von euch (mit --config electron-builder.local.yml), typecheck von main (über scripts/quality/schwer.mjs).

2. tests/unit/shared/agent-api/define-operation.test.ts: main hat diese Datei geändert, ihr habt die Blöcke nach kernel-operations.test.ts verschoben. Die Änderung aus main gehört in den verschobenen Block, sie darf nicht verschwinden. Danach prüfen, dass die Erwartungen (Kernkatalog, API-Version) zum zusammengeführten Stand passen und nicht nur zu einer Seite.

Achtet außerdem auf Stellen ohne Textkonflikt: neue Regeltests aus main (session-wege, bestand) und die Beobachtung je Worktree aus #441 an Board und Studio.

Prüfen: Typprüfung, ESLint auf die geänderten Dateien, Regeltests, die Tests der beiden Konfliktdateien und machine-lock. Unabhängig gegenlesen, dann den vollen Commit hier nennen. Übertragen wird nach dem Ja des Nutzers bei der Integration, danach läuft die volle CI von Hand.
