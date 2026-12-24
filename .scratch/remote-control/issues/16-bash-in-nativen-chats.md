---
stage: build
---

# 16: Befehle in nativen Chats, am Rechner und vom Handy

**What to build:** Ein neuer nativer Chat darf Dateien ändern und Befehle ausführen, jeweils nach Freigabe. Eine Freigabe gilt einmal oder für genau diesen Befehl, bis der Chat schließt. Das gilt am Rechner und für Chats, die das Handy beginnt.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Pull Request](../specs/idee-bis-pr.md) · Entscheidungen 12, 13, 14

**Anforderungen:** A5

## Abnahmekriterien

- [ ] Ein neuer nativer Chat beginnt mit „Erst fragen“, wo der Anbieter Befehle freigeben lässt, sonst mit „Mit Dateifreigabe“, sonst mit „Nur lesen“; „Nur lesen“ bleibt wählbar.
  - Prüfung: critical · Unit-Test der Vorgabe je Anbieterfähigkeit · manual
- [ ] „Für diese Session erlauben“ gibt danach nur genau denselben Befehl frei; jeder andere fragt, auch wenn er mit dem erlaubten beginnt.
  - Prüfung: critical · Unit-Test von Regel und Hauptprozess · manual
- [ ] Die Erlaubnis endet mit dem Chat und wird nie gespeichert.
  - Prüfung: critical · Unit-Test mit Neustart · manual
- [ ] Das Handy startet mit „Nur lesen“ oder „Erst fragen“, und Folgeaufträge behalten die Wahl; weitere Berechtigungen lehnt der Rechner ab.
  - Prüfung: critical · Test des Starts am Hauptprozess · manual
- [ ] Ein Handy mit dem Recht „Freigaben und Terminaleingaben“ kann einen Befehl einmal oder für die Session erlauben.
  - Prüfung: standard · Komponententest der Handyseite · studio
- [ ] Automationen, Reviews, Mail und Delegation bleiben lesend.
  - Prüfung: critical · bestehende Tests bleiben unverändert grün · manual

## Comments

- 24.12.2026, Nutzer: „Ich brauche außerdem auch bash zugriff in chats die ich remote starte, generell brauchen auch native-sessions bash zugriff.“
- Offen: Die Warteschlange schickt einen Folgeauftrag weiterhin nur im Lesemodus selbst ab. Mit „Erst fragen“ wartet er auf „Senden“ (Regel in `native-queue.ts` und `native-commands.ts`).
