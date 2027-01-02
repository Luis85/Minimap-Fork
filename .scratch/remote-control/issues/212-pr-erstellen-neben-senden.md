---
stage: verify
---

# 212: „PR erstellen“ statt „Abzweigen“ neben Senden

**What to build:** Neben „Senden“ steht „PR erstellen“ und macht aus den Änderungen des Chats einen Draft-PR; abgezweigt wird an den Nachrichten.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-015 · Verwandt: 22, 30, 68, 70

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 71 (würde geändert), 73, 76

## Anlass

Der Nutzer am 26.12.2026: „im composer möchte ich neben dem send button lieber einen pr erstellen button haben. die branch funktion ist [über] die icons an den nachrichten schon gut abgebildet“.

**Nutzen:** Der Weg vom Gespräch zum Pull Request ist ein Tipp, und der Platz neben „Senden“ gehört nicht mehr einer Funktion, die es schon an den Nachrichten gibt.

## Befund

**Belegt** (nur gelesen):

- „Abzweigen“ neben „Senden“ ist `BranchButton.vue`, eingebunden nur in `ComposeDock.vue`. An fertigen Antworten steht es in `BranchOff.vue`; danach nennt das Eingabefeld die Stelle.
- Einen Draft-PR legt das Handy heute nur für Ideen an (`use-publish.ts`, `PublishBar.vue`). `idea-publisher.ts` weist jede Session ohne Idee und jede im Hauptordner mit `gone` ab, und `foreign` weist einen Branch ab, der mehr als den Entwurf ändert.
- Repository und „öffentlich“ oder „privat“ stehen dort vor dem Antippen da, und derselbe Aufruf legt nie zwei an (22).

**Folgerung:** Der Knopf allein reicht nicht. Für normale Chats fehlt der Weg am Rechner, der Codeänderungen committet, pusht und den Draft-PR öffnet.

## Abnahmekriterien

- [x] Neben „Senden“ steht „PR erstellen“ statt „Abzweigen“. Abzweigen an jeder fertigen Antwort geht wie bisher, samt Stelle im Eingabefeld und Zurücksetzen.
  - Prüfung: standard · Komponententest · manual
- [x] Der Tipp zeigt zuerst Repository, „öffentlich“ oder „privat“, Titel und die geänderten Dateien. Erst die Bestätigung committet, pusht und legt an; ohne diese Angaben ist sie gesperrt.
  - Prüfung: critical · Komponententest · manual
- [ ] In einem Chat mit eigenem Worktree entsteht genau ein Draft-PR aus dessen Änderungen, auch bei doppeltem Antippen oder verlorener Antwort. Er ist mit dem Chat verknüpft.
  - Prüfung: critical · Test am Hauptprozess mit falschem GitHub · manual
- [x] Im Hauptordner legt der Knopf nichts an und nennt den Grund. Änderungen anderer Chats gelangen nie in den Pull Request.
  - Prüfung: critical · Unit-Test · manual
- [x] Hat der Chat schon einen offenen Pull Request, führt der Knopf dorthin.
  - Prüfung: standard · Komponententest · manual
- [x] Ohne Änderungen oder während der Agent arbeitet, ist der Knopf gesperrt und sagt, warum. Ohne das Recht „Sessions starten“ fehlt er.
  - Prüfung: standard · Komponententest
- [x] Scheitern Commit, Push oder GitHub, stehen Grund und „Erneut versuchen“ da, und keine Änderung geht verloren.
  - Prüfung: critical · Unit-Test je Grund
- [x] Text im Eingabefeld bleibt beim Erstellen stehen und wird nicht gesendet.
  - Prüfung: standard · Komponententest
- [x] Ideen behalten ihren Weg zum Draft-PR (22) und zeigen keinen zweiten Knopf dafür.
  - Prüfung: standard · Komponententest

## Comments

- 26.12.2026, Feedback: Annahmen: „PR“ heißt Draft-PR wie bei den Ideen, und vor dem Anlegen steht eine Bestätigung. Das Verhalten im Hauptordner ist beim Nutzer angefragt (FB-015).
- 26.12.2026, Feedback: Folge: Solange die erste Antwort eines Chats noch läuft, lässt sich dort nicht mehr abzweigen; später geht es während eines Laufs nur ab einer früheren Antwort.
- 26.12.2026, Projektleitung: Vom Nutzer entschieden: Im Hauptordner ist der Knopf gesperrt und nennt den Grund. Ticket freigegeben, nach 213.
- 26.12.2026, Umsetzung: Gebaut. Am Rechner `work-publish.ts` (Git, Push, GitHub) und `chat-publisher.ts` (welcher Chat es darf), am Handy `use-work.ts`, `PullButton.vue`, `WorkBar.vue`. Festgelegt: Der Titel kommt aus dem Namen des Chats und wird nur angezeigt. Gesperrt ist der Knopf auch, wenn im selben Worktree ein Chat aus einem anderen Gespräch gearbeitet hat oder der Branch Commits von vor dem Worktree enthält, die nicht im Hauptbranch sind. Verlangt das Projekt Git-Hooks oder Signaturen, legt Minimap wie bei Ideen nichts an und sagt es. Mit dem Chat verknüpft wird der Pull Request über seinen Branch. Nicht geprüft: ein echter Pull Request auf GitHub.
- 26.12.2026, Umsetzung: `Entwurf grün` für `9f9bc9b4c9` ([Lauf 51996508063](https://github.com/MichaelKayos/Minimap/actions/runs/51996508063)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen: ein echter Pull Request auf GitHub. Mit nachgestelltem GitHub entsteht genau einer, auch bei doppeltem Tipp.
