# 05: Live-Check: Listet `claude agents` Prozesse von `claude -p`?

**What to build:** Mit einer echten Installation von Claude Code nachsehen, ob `claude agents --json` (mit und ohne `--all`) einen laufenden Prozess von `claude -p --session-id <id>` listet, und das Ergebnis bei Q11 in `spec.md` festhalten.

**Type:** task

**Status:** ready-for-human — braucht eine echte Installation von Claude Code und ein Konto

Plan: [spec.md](../spec.md), Q11. Native Claude-Sessions: `src/main/adapters/claude-native/`; Abfrage: `src/main/sessions/activity.ts`, Port `src/main/ports/claude-cli.ts` (`listAgents`).

## Abnahmekriterien

- [ ] Für einen laufenden `claude -p --session-id <id>`-Prozess ist belegt, ob `claude agents --json` ihn listet, mit welcher `sessionId`, welchem `kind` und welchem Status; ebenso mit `--all` nach seinem Ende. Version von Claude Code und System stehen dabei.
  - Prüfung: critical · Ausgabe von `claude agents --json` (gekürzt, ohne Inhalte) unter `## Comments`; der Nutzer bestätigt den Lauf · manual
- [ ] Das Ergebnis steht als Nachtrag mit Datum bei Q11 in `spec.md`. Listet `claude agents` die Prozesse nicht, bleibt die Regel aus Q11 als Schutz bestehen; listet es sie, nennt der Nachtrag den Unit-Test aus [02](02-native-sessions-melden-status-und-ende.md), der die Doppelmeldung verhindert.
  - Prüfung: review · Nachtrag und Kriterium in 02 widersprechen sich nicht · manual

## Comments
