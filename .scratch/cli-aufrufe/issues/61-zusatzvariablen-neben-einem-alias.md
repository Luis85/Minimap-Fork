---
stage: ready
---

# 61: Zusatzvariablen neben einem Alias der Login-Shell

**What to build:** Zusatzvariablen des Nutzers gelten auch dann zuletzt, wenn `claude` auf macOS oder Linux ein Alias oder eine Funktion ist und die Startdatei der Shell dieselbe Variable setzt.

**Type:** bug

**Status:** ready-for-agent

Aus der Prüfung von 52, Kriterium 4 (Befund durch Lesen, nicht nachgestellt). Nur dieser Fall läuft über die Shell (ADR 0007).

## Einstiegspunkte (Stand 8937986f4)

- `src/main/adapters/platform/unix.ts`: `runClaude` gibt die Variablen der Shell mit und startet `claudeCommand(args)`; die Startdatei läuft danach
- `tests/unit/main/adapters/platform/darwin.test.ts`

## Abnahmekriterien

- [ ] Auf macOS nachgestellt: Alias `claude` und `export X=shell` in `.zshrc`, Zusatzvariable `X=nutzer`; das Ergebnis steht unter `## Comments`.
  - Prüfung: standard · Lauf von Hand · manual
- [ ] Tritt der Fehler auf, sieht `claude` den Wert des Nutzers; Werte stehen dabei nicht im Klartext in der Prozessliste.
  - Prüfung: standard · Unit-Test des Aufrufs, dazu der Lauf von Hand · manual

## Comments

- 2026-12-23 (Nutzerentscheidung): wird in PR #348 gebaut.
