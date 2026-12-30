# 46: Typprüfung und ESLint stellen sich nicht in die Warteschlange

**What to build:** Auch eine einzeln gestartete Typprüfung und ESLint warten, bis auf dem Rechner genug Speicher frei ist, so wie `check:fast` und `build` es schon tun.

**Blocked by:** None

**Type:** bug

**Status:** needs-triage

`npm run typecheck` und ein direkter Aufruf von ESLint stehen nicht in der Liste der Befehle, die sich in die Warteschlange des Rechners stellen (`AGENTS.md`, „Machine queue“). Mehrere Sessions auf einem kleinen Rechner starten sie darum gleichzeitig.

Gemessen am 30.12.2026, 19:49 Uhr, auf einem Rechner mit 7,7 GB: Eine Typprüfung (2,2 GB), ESLint (1,5 GB) und ein Build (1 GB) liefen nebeneinander. Verfügbar blieben 1,1 GB, 5,1 GB waren ausgelagert. Claude Code beendete wartende Hintergrundbefehle einer Session. Eine Minute später waren wieder 3,6 GB verfügbar.

- [ ] `npm run typecheck` und `npm run lint` warten in der Warteschlange, bis ihr Anteil an Speicher und Kernen frei ist, und nennen, worauf sie warten.
  - Prüfung: review · Unit-Test je Befehl
- [ ] Startet ein Befehl aus der Warteschlange sie als Teilschritt, warten sie nicht auf ihn.
  - Prüfung: critical · keine gegenseitige Blockade · Unit-Test
- [ ] Die Anleitung nennt für ESLint über einzelne Dateien einen Weg, der auch wartet.
  - Prüfung: standard · `AGENTS.md`

## Comments

- 30.12.2026, Umsetzung: Angelegt auf Wunsch der Projektleitung, nur festgehalten. Offen für die Einordnung: Ein direkter Aufruf von `node_modules/.bin/eslint` lässt sich nicht abfangen, dafür bräuchte es einen eigenen Befehl. Verwandt mit 45.
