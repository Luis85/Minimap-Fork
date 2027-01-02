# 575: Das PR-Formular nennt den Ausweg, wenn sein Entwurf unlesbar wird

**What to build:** Wird der gespeicherte Entwurf erst nach dem Öffnen des Formulars unlesbar, sagt die Meldung, was der Nutzer tun kann.

**Type:** bug

**Status:** ready-for-agent

## Befund

`src/renderer/src/stores/pr-prompt.ts`, `stillPresent`: Scheitert das erneute Lesen vor dem Versand, bricht der Start ab, ohne den Weg zu nennen, den das Formular beim Laden nennt (zweite Bestätigung, `pr-prompt-queue.ts`).

## Abnahmekriterien

- [ ] Wird die Datei nach dem Laden unlesbar, nennt die Meldung denselben Ausweg wie beim Laden.
  - Prüfung: standard · Komponententest
- [ ] Der Ausweg führt zum Ziel, ohne getippten Text zu verlieren und ohne zwei Aufträge.
  - Prüfung: critical · Unit-Test

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus der Prüfung von Fork #30 auf 254c70ce22, Schwere P3. Stellen gelesen, den Ablauf nicht selbst nachgestellt. Bau erst nach dem Merge von Fork #30.
