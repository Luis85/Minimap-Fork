# 386: Minimap wartet auf Ereignisse, statt immer wieder nachzusehen

**What to build:** Wo eine Quelle Änderungen melden kann, liest Minimap erst nach einer Meldung. Regelmäßiges Nachsehen bleibt nur, wo es keine Meldung gibt oder als seltenes Netz darunter, mit Grund.

**Type:** task

**Status:** needs-triage

Verwandt: 350 (Last am Hauptthread, erster Schritt für die Sessionliste), 380 (nur schicken, was neu ist)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Anlass

Der Nutzer am 29.12.2026: „können wir die abfrage der chatverläufe nicht eventdriven machen? Ich habe das gefühl, dass wir zuviel pollen anstatt zu subscriben“

**Nutzen:** Weniger Last im Hintergrund, Änderungen erscheinen schneller.

## Befund

Nur gelesen, am Stand `1e87533448`, nichts gemessen:

- Die Verläufe von Claude Code werden schon beobachtet (`watchTranscripts`). Der Engpass dort gehört zu 350.
- Regelmäßig nachgesehen wird unter anderem hier: Status laufender Sessions über `claude agents` (`sessions/activity.ts`), Branch des Checkouts alle 2 s (`git/checkout-watch.ts`), Worktrees alle 5 s (`git/worktree-watch.ts`), Branches und Whiteboards alle 0,5 s (`git/branch-watch.ts`, `canvas/watch.ts`), Prüfungen nativer Chats alle 0,5 s (`sessions/native-verification.ts`). Ob und wann jeder Takt ruht, ist je Stelle zu klären.

## Abnahmekriterien

- [ ] Eine Liste nennt jeden Takt im Kern: was er liest, wie oft, ob er ohne Fenster und Handy ruht, was er kostet und ob es eine Meldung gäbe.
  - Prüfung: standard · Liste mit Messung aus der Aufzeichnung
- [ ] Je Takt steht eine Entscheidung mit Grund: durch eine Meldung ersetzen, seltener als Netz, oder behalten.
  - Prüfung: standard · Architekt
- [ ] Ein Test verhindert neue Takte ohne eingetragenen Grund.
  - Prüfung: standard · Regeltest
- [ ] Verpasste Meldungen heilen sich, auch nach dem Aufwachen des Rechners und auf Netzlaufwerken.
  - Prüfung: critical · Test mit ausbleibender Meldung

## Comments

- 29.12.2026, Projektleitung: angelegt aus der Frage des Nutzers. Vorschlag: nach 0.1.0, weil es viele Stellen berührt; der Teil zur Sessionliste kommt mit 350 vor den Merge von #372.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt nach 0.1.0.** Bleibt bis dahin auf `needs-triage`. Der Teil zur Sessionliste bleibt in 350, vor dem Merge von #372.
- 29.12.2026, Projektleitung: Fund der Cloud, passt hierher: Der Strom jeder Ansicht liest den ganzen Chat, nur um „geändert“ zu melden (`session-views.ts`), und das Handy holt ihn danach noch einmal. Besser meldet der Strom nur die Änderung.
