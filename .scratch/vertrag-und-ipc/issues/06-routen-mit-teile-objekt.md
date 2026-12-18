# 06: Routen einheitlich mit einem Teile-Objekt anmelden

**What to build:** Jede Route nimmt ihre Teile als ein Objekt statt nach Position, `routeAll` verliert die toten `?.` an Pflichtfeldern, und `setupPolicy` zieht in die Funktion `providers`.

**Type:** task

**Status:** needs-triage

## Befund

- `src/main/ipc/routes/all.ts:326-340`: `routeInbox` mit 13 Argumenten nach Position; die Signatur `src/main/ipc/routes/inbox.ts:62-76` baut im Standardwert sogar einen Schreiber (`:70`).
- Ebenso nach Position: `routeNative` (`all.ts:250`), `routeProviders` (`all.ts:260`), `routeGit` (`all.ts:283`), `routeCanvas`, `routeSearch` (`all.ts:324-325`), `routeRecent` (`all.ts:373`). Andere Routen nehmen ein Objekt; wer eine Route erweitert, zählt Reihenfolgen.
- `all.ts:224`, `:370`, `:384`, `:390`: `parts.policy?.…`, `list?.holdBackground`, `sessions?.resume`, obwohl `policy` (`:173`), `list` (`:176`) und `sessions` (`:112`) Pflicht sind. Der Typ und der Code widersprechen sich.
- `all.ts:201-210`: `setupPolicy` entscheidet über Vertrauen und Provider in der Sammlung der Routen.
- `all.ts:174`: Typ-Import `import('../../providers')` mitten in `RouteDependencies`.
- PR #49 baut `all.ts` um (444 Zeilen, Erweiterungen unter `src/main/ipc/plugins/`), löst das aber nicht. Erst nach dem Merge von PR #49 beginnen.

## Abnahmekriterien

- [ ] Keine Route in `routeAll` bekommt mehr als `router` und ein Objekt mit Teilen.
  - Prüfung: standard · Typprüfung grün, Aufrufe in all.ts lesen sich ohne Positionen · manual
- [ ] Keine `?.` an Pflichtfeldern von `RouteDependencies`; was wirklich fehlen kann, ist im Typ optional.
  - Prüfung: standard · Typ und Code stimmen überein · manual
- [ ] `setupPolicy` liegt in `src/main/providers/` mit eigenem Unit-Test.
  - Prüfung: standard · Test grün · manual
- [ ] Verhalten unverändert.
  - Prüfung: standard · tests/unit/main/ipc/routes bleibt grün · manual

## Comments
