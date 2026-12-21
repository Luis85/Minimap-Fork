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

## Comments
