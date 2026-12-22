# 20: Startprompts von Terminal, Hintergrund und PTY über das Prompt-Modul

**What to build:** Startprompt von `claude --bg` und der Antwort an Hintergrund-Sessions, Codex-Terminal, `agy -i` und die PTY-Übergabe (`app/workflow-session-delivery.ts`, `workflow-prompt.ts`) nehmen den Schutzsatz und den Kodierer `terminal` bzw. `antigravity`.

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Schutz für alle Argument-Wege: NUL und Steuerzeichen, `--`, Einzelwortschutz; `agy -i` bekommt ihn neu, das Codex-Terminal den Einzelwortschutz.
  - Prüfung: standard · Tests je Weg, wörtliche Aufzeichnung mit sichtbarem Unterschied nur bei `agy -i` und Codex-Terminal · manual
- [ ] PTY: `!` und `/` am Anfang abgelehnt wie heute, Verweise als `@pfad`-Zeilen, Präfix `Skill <name>`, Bracketed Paste.
  - Prüfung: standard · `app/workflow-prompt.test.ts` grün · manual
- [ ] Antwort an Hintergrund-Sessions: Grenze 32 000 Bytes über den Schutzsatz, an Zeichengrenze.
  - Prüfung: standard · `background-turns.test.ts` grün, Test mit Mehrbytezeichen an der Grenze · manual
- [ ] Nachtrag 2026-12-22 (Q25): Die Antwort an Hintergrund-Sessions über 32 000 Bytes wird mit `too-large` abgelehnt wie der Agenten-Turn (P6), nicht mehr an der Zeichengrenze gekürzt; ersetzt das Kürzen im Kriterium zur Grenze von 32 000 Bytes.

## Comments
- 2026-12-21 (Umsetzung, Writer): Kodierer `shared/prompts/encode/terminal.ts` (`terminalArgument` für `claude --bg` und Codex-Terminal, `backgroundReply`, `ptyText`, `bracketedPaste`) und `encode/antigravity.ts` (`antigravityInteractive` für `agy -i`), ein Schutzsatz für alle Argument-Wege über `USER_TEXT` (P5): Steuerzeichen entfernt, `\r\n` zu `\n`, Einzelwortschutz (`endOfOptions`), nur Leerraum ergibt kein Argument, Überlänge `too-large` (`MAX_PROMPT` Zeichen); nur die Antwort an Hintergrund-Sessions kürzt (32 000 Bytes, `clip` an Codepunkten, Kopf + `[…]` + Ende). `--` setzt weiter der Katalog (`claude.background`, `claude.terminal`, `claude.background-answer`, `codex.terminal`); `agy -i` kann kein `--` zwischen Flag und Wert nehmen, darum bekommt ein Text mit `-` am Anfang ein Leerzeichen davor. Überlänge startet nichts: `backgroundStartCall`/`terminalCall` geben `Refused<PromptReason>`, Fehler `too-large` mit `failures.newSession.promptTooLong`; Codex `invalid`, `agy` `not-started`. PTY: `!`/`/` am Anfang abgelehnt wie bisher, `Skill <name>` davor, Verweise als `@pfad`-Zeilen dahinter (heute ohne Verweise im Workflow), Bracketed Paste aus dem Kodierer; Steuerzeichen aus Platzhaltern werden jetzt entfernt statt abgelehnt. Sichtbare Unterschiede der Aufzeichnungen: `agy-interactive/{schalter,einzelwort,terminalausgabe}`, `codex-terminal/{einzelwort,leerraum,terminalausgabe}`, dazu `claude-bg/terminalausgabe` (Steuerzeichen, CRLF), `bg-reply/{einzelwort,terminalausgabe}` und `fixtures/cli-aufrufe/claude-background-answer/fortsetzen.json` (Einzelwortschutz „ja “, „Antwort “). `MINIMAP_INBOX_TURN` im Weg `claude.turn` geheim wie `env-catalog.ts` und `minimap.inbox`, Test über alle Wege in `catalog.test.ts`. Offen: ob `agy` `-i=<text>` nimmt (dann echtes `--`-Gegenstück), ungeprüft, kein `agy` auf dem Rechner.
- 2026-12-22 (Interview, Orchestrator): Entscheidung Q25 in der Spec; Nachtrag als offenes Kriterium.
