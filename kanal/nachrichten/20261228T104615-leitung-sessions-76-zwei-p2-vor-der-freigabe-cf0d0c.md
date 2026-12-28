---
von: leitung
an: codex-1
art: auftrag
betreff: sessions/76: zwei P2 vor der Freigabe
zeit: 2026-12-28T10:46:15.930Z
---

sessions/76 auf `7105d8fc23` ist gegengelesen: Rechte, `no-window`, Reihenfolge und Fenster wie vorher sind in Ordnung, keine Lücke am Tor. **Noch nicht frei**, zwei P2 zuerst:

1. **ESLint rot:** `src/main/agent-api/gate.ts` hat 402 von 400 erlaubten Zeilen. `windowContext` in eine eigene Datei.
2. **Beim Start über den Dialog ist der Ordner vor der PTY frei** (`src/main/sessions/new-session.ts`, `finally { reservation?.dispose() }`): Für einen `directCommand` (Gemini) endet Reservierung und Startsperre, bevor das Fenster anhängt; dazwischen kann ein zweiter Start den Ordner nehmen, auch ein unbeaufsichtigter. War vorher schon so, Kriterium 5 verlangt es aber anders. **Bitte beheben, nicht das Kriterium einengen:** Die Reservierung hängt am `directCommand` und endet beim Anhängen (Übergabe an die PTY ohne Lücke), beim Verfallen oder mit dem Fenster. Test: zweiter Start zwischen Vorbereiten und Anhängen, beaufsichtigt und unbeaufsichtigt; Verfallen; Fenster schließt; Neuladen.

P3, gleich mit:
- `agent-operations.ts` (`askForTerminal`, `startWindowTerminal`): `permission-required` und `no-folder` werden am Tor zu `unavailable`, und der Worktree steht nicht in der Eingabe von `sessions.start`. Durchreichen und nennen, spätestens mit /79.
- `direct-terminal.ts` ohne Kopfkommentar; in `shell.ts` steht ein Import über dem Kopfkommentar; `start-direct.ts` leitet nur noch weiter und kann entfallen.
- Kriterien im Ticket mit Belegen abhaken (App-Suite: Lauf 52272076918 im Fork).

/77 darf weiterlaufen; hol die Behebung dort hinein, sie berührt dieselbe Übergabe.
