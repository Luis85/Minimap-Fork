# 22: `ViewHost` und der Ansichts-Vertrag

**What to build:** Eine Region zeigt eine Ansicht nur über Typ-ID und Angaben durch `ViewHost`; Fokus, Esc, Verlauf, Name im Tab und Ansage laufen über den Vertrag.

**Type:** task

**Blocked by:** 21

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 5, 17, 49

**Anforderungen:** A8, A9, A11, A21

## Abnahmekriterien

- [ ] `ViewHost` zeigt zu Typ-ID und Angaben die Ansicht aus dem Register und lädt sie erst dann; die Angaben prüft das Schema der Ansicht.
  - Prüfung: standard · Komponententest: Lader läuft erst beim Zeigen; ungültige Angaben zeigen keine Ansicht · test
- [ ] An einer Probe-Ansicht geprüft: Fokus nach dem Zeigen, Esc, Eintrag im Verlauf, Name im Tab, Ansage. Die Ansicht importiert dafür keinen Store des Rahmens.
  - Prüfung: standard · Komponententest je Punkt · test
- [ ] Eine Ansicht darf über `ViewHost` eine andere aufnehmen; sie spricht eine andere nie direkt an, sondern löst einen Befehl aus oder gibt dem Rahmen einen Wunsch (`navigate`).
  - Prüfung: standard · Test: Ansicht in Ansicht; Probe-Ansicht ohne Import einer anderen Ansicht · test
- [ ] Das Budget des Einstiegs hält.
  - Prüfung: standard · `npm run budget` · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
