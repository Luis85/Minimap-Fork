# agenten-zugriff/40: Merkmale am Katalogeintrag

Geprüft: `be2bd5a01f250b793cca064e4bc15892f9f6b842` (`pr-369/agenten-zugriff-40`, auf 38), zwei Prüfer und ein Gegenprüfer, 25. Dezember 2026. Ticket aus M2. **Hält wegen MERKMAL-1 (P1).** Kein P0.

Die übrigen Kriterien sind erfüllt: 33 Operationen, 33 Werkzeuge, dieselbe Liste wie vorher. Dass `callers: 'human'` noch niemanden abweist, verlangt Kriterium 4 so; keine Operation trägt es, Kommentar und Rezept warnen, ein wörtlicher Test schlägt an, sobald eine es bekommt. Die elf Abweichungen: keine gefunden.

- **MERKMAL-1 (P1), Kriterium 3: Der Vergleich stabiler Operationen übersieht eine geänderte Eingabe, wenn `publishedInput` sie verdeckt.** `tests/support/stable-operations.ts:14`, `src/shared/agent-api/mcp-face.ts:79` und `87`. Aufgenommen wird `publishedInput` anstelle des Schemas `input`, gegen das das Tor prüft. Zweimal nachgestellt, auch an der echten `interactions.create`: Typ geändert und neues Pflichtfeld, kein Test wird rot, obwohl jeder alte Aufruf `invalid-input` bekäme. Betroffen ist heute nur `interactions.create`, und noch ist keine Operation stabil. Vorschlag: beides aufnehmen, dazu ein Testfall mit gleichem `publishedInput` und geändertem `input`.
- **MERKMAL-2 (P2): Ein vergessenes `mcpTool` fällt keinem Test auf.** Der Kopf von `tools-offered.test.ts` verspricht es, das Beispiel im Rezept (`docs/howto/neue-operation-der-agenten-api.md:12-24`) zeigt das Merkmal nur im Kommentar. Vorschlag: im Beispiel als echte Zeile, dazu eine wörtliche Liste der Aufrufe ohne Merkmal, heute leer.

Widerlegt: `AGENT_API_VERSION` bleibt 1.7. Die Nebennummer hebt nach `zielarchitektur.md:1335` der Koordinator einmal je Welle. **Merkposten für das Zusammenführen der Welle.**

## Frage an den Nutzer, hält nichts auf

`autopilots.withdraw` entfernt den eigenen, nicht eingeschalteten Vorschlag eines Agenten ohne Papierkorb. Nach E186 trägt „zerstörend“, was Daten endgültig löscht; `pakete-m2.md:247` sagt, `withdraw` lösche nicht endgültig, und das stimmt am Code nicht. Zählt ein solcher Vorschlag als Daten? Damit hängt zusammen, dass ein fremdes Codex vor `ecs_edit`, `autopilots_propose` und `autopilots_withdraw` nach der Messung im Repository vermutlich nicht mehr selbst nachfragt. Minimaps eigene Freigabe („Steuern“) gilt weiter.

Nicht geprüft: Typecheck, E2E, ein echter Codex- oder Claude-Client.

## Nachprüfung auf `32f5f53b8ece958ff698e5e8ce9663f380d07921`, 25. Dezember 2026

Selbst geprüft, mit Gegenproben. **MERKMAL-1 und 2 sind weg, kein neuer Befund.** An der echten `interactions.create`: gleiches `publishedInput`, aber geänderter Typ oder neues Pflichtfeld in `input` ist jetzt rot, unverändert grün. Fehlt `mcpTool` an einer Operation, wird der neue Test rot und nennt sie. 484 Tests des Bereichs grün. Grenze, im Kommentar genannt: Prüfregeln ohne Gegenstück in JSON Schema sieht der Vergleich nicht.

**Darf nach dem Schnitt von M1 gemergt werden**, zusammen mit 32 und 38, die der Branch enthält und deren Nachprüfung noch läuft.
