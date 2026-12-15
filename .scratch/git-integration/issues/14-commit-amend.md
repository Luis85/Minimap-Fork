---
stage: verify
---

# 14: Native Commits und Amend aus der Git-Leiste

**What to build:** Git soll für den ersten und weitere manuelle Commits Projekt-Hooks und Signaturen anwenden. Die ursprüngliche Nachricht bleibt bei einem Amend ohne neuen Text erhalten.

**Type:** task

**Blocked by:** 12, 13

**Status:** claimed

## Abnahmekriterien

- [x] Erstcommit, gewöhnlicher Commit und Amend mit und ohne neue Nachricht nutzen den nativen Git-Prozess. Die Bedienelemente und das Tastaturkürzel sind erreichbar.
- [x] Die Prüfung vor Amend nennt den veröffentlichten oder unklaren Stand. Eine geänderte Auswahl oder Spitze verhindert die Wirkung.
- [x] Erfolgreiche und abgelehnte Hooks, SSH-Signatur und abgelehnte Signierung sind mit echtem Git geprüft. Andere Vormerkungen gehen nicht verloren.
- [x] Ein abweichender Commit führt zur Anzeige und erneuten Prüfung. Chat und Workflow behalten den bisherigen Schutz.

## Comments

15.12.2026 · Welle 2, [Verhalten und Grenzen](../../../docs/adr/0025-manuell-committen-und-pushen.md). Erster gemeinsamer Lauf von `npm run check` bei der Typprüfung gestoppt. Das im Quellstand eingeführte Merkmal remotesStamp fehlte im IPC-Schema.

```text
src/shared/contract/git-actions.ts(21,3): error TS2345
src/shared/contract/git-actions.ts(37,3): error TS2345
src/shared/contract/git-bar.ts(29,3): error TS2345
Property 'Schema und Typ unterscheiden sich in' is missing
```

Zweiter Lauf nach Korrektur des Schemas bei oxlint gestoppt.

```text
src/renderer/src/components/git-bar/GitRunBar.vue:21:26: error vue(return-in-computed-property): Expected to return a value in computed property.
```

Die Laufzeile gibt für nicht sichtbare Aktionen ausdrücklich undefined zurück. [Vollständiger Prüfverlauf](../specs/welle-2.md).

Dritter Lauf von `npm run check` nach 13.386 bestandenen Tests bei einer veralteten Erwartung abgebrochen.

```text
FAIL |node| tests/unit/main/ipc/routes/git-bar.test.ts > routeGitBar (git/06) > liest für die Umgebung des Fensters
AssertionError: expected { ok: true, …(5) } to deeply equal { ok: true, …(4) }
```

Der Routentest prüft nun den Bestätigungsstand für Amend auch ohne vorgemerkte Dateien. Auf Anwendungsstand `694f2b418` mit der Testkorrektur `be6cc8fa7` bestanden anschließend `npm run check` und beide Änderungsprüfungen gegen 3c895c374 und a59cd3420. Beide Browser, Windows-Electron und die Live-Probe mit lokalem Bare-Remote bestanden. [Grenzen und Vorprüfung der Integration](../specs/welle-2.md). Zur gemeinsamen Abnahme vorgelegt.
