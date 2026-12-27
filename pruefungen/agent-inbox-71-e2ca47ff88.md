# Prüfung Zustellung nach kurzer Git-Sperre, `e2ca47ff88` (agent-inbox/71)

**Urteil: frei.** Keine doppelte Zustellung, kein zweiter Schreiber, keine Dauerlast. Die Punkte unten gibt es genauso in `main`.

1. **Mittel, offenes Kriterium: Sperre zwischen Reservierung und Start** (`delivery-engine.ts:237`). Der Auftrag steht auf „unklar“, zehn Minuten geht nichts, der Empfänger bleibt belegt, bis der Nutzer eingreift. Erprobter kleiner Weg: `failed`/`interrupted` statt `uncertain` setzen (der Anbieter lief sicher noch nicht) und `projection.run()`; `settleCanceled` (`dispatch.ts:95`) holt die Quittung auch dafür nach; `interruptedTogether` (`dispatch-plan.ts:141`) gilt auch bei `running`. Dann geht „Erneut beauftragen“ sofort. Kein automatischer Neustart. Dazu Bündel, Worktree und Absturz mittendrin testen.
2. **Mittel, neues Ticket: Sperre am Ende des Turns** (`delivery-turn.ts:287`). Der Agent ist fertig, die Antwort erscheint nicht, der Empfänger bleibt belegt. Vor dem Verwerfen kurz und begrenzt warten, solange der Checkout nur unbestimmt ist.
3. **Klein:** Testlücke zu `undecided.stop()` nach gelungenem Lesen (`index.ts:200`); `delivery-reprojection.ts:31` schluckt einen Wurf ohne Protokoll.
