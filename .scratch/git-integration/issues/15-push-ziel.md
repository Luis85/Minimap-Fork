---
stage: verify
---

# 15: Push-Ziele und Upstream an die ausgewählte Arbeit binden

**What to build:** Den wirksamen Push-Remote und Branch bestimmen. Erstveröffentlichung, abweichende Namen und getrennte Remotes unterstützen.

**Type:** task

**Blocked by:** 12, 13

**Status:** claimed

## Abnahmekriterien

- [x] Der reguläre Push verwendet die angezeigte Arbeitskopie, eine vollständige Quell-ID und eine ausgewählte, vollständige Zielreferenz.
- [x] Abweichende Branch-Namen, getrennte Remotes und erster Push mit anschließender Upstream-Zuordnung sind geprüft.
- [x] Andere Push-Adresse, geänderte Quelle und unklare Ziele verhindern eine ungewollte Veröffentlichung. Die Löschung eines anderen Branches durch implizite Refspecs ist ausgeschlossen.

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
