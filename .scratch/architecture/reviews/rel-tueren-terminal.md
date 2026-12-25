# Pakete rel-tueren und rel-terminal: Behebung der Release-Befunde

Geprüft und gegengeprüft am 25. Dezember 2026, gebaut von der Rahmen-Sitzung für den Umbau, Basis `cb70ecfb9`. Befunde REL-27 bis 33, 36 und 39 bis 43 stehen in `release-tueren.md` und `release-terminal.md` auf `pr-369/release`.

| Paket | Commit | Urteil |
| --- | --- | --- |
| `pr-369/paket-rel-terminal` | `c7e8429a2` | **darf nach `pr-369/stand`**: alle sechs Befunde weg, 25 Tests sind ohne die Behebung rot, ein neuer P2 |
| `pr-369/paket-rel-tueren` | `719c8f871` | **hält**: sechs von sieben weg, REL-29 nur zum Teil (TUEREN-1, P1) |

Kein zweiter Schreiber, kein Tippen ohne Muster, kein ausgeführter Befehl vom Handy. Nicht geprüft: Typen, ESLint, E2E, der Fokus in der laufenden App.

## TUEREN-1. P1 · Der Dialog verschweigt weiter, dass ein Entzug nicht gespeichert ist

**Stelle:** `src/renderer/src/components/sessions/RemoteControl.vue`, `show()` und `unsaved`; `src/main/remote-control/shares.ts`, `inspect()`; `src/main/adapters/remote-control/identity.ts`, `pairing()`

**Befund:** Nachgestellt mit echtem Dialog, echter Kopplung und scheiterndem Schreiben:
- „Alle Geräte entfernen und beenden“, dann „Remote Control aktivieren“: Der Hinweis verschwindet, das Gerät steht weiter in der Datei.
- Ein neu geöffnetes oder zweites Fenster zeigt den Hinweis nie, denn er lebt nur in der Komponente.

Nach einem Neustart hat das entfernte Gerät wieder Zugang, und der Nutzer sah zuletzt einen sauberen Dialog. Das widerspricht `docs/remote-control.md`: „Der Dialog sagt es, bis eine Änderung an den Geräten gespeichert ist“. Die Lücke bestand vorher, sie ist der Kern von REL-29. Umgekehrt behauptet der Dialog den Fehler weiter, nachdem das Einschalten ihn gespeichert hat.

**Vorschlag:** Der Hauptprozess kennt den Stand und meldet ihn über `inspect`, auch bei ausgeschalteter Freigabe; der Dialog zeigt nur diesen Stand. Tests mit echtem `pairing`: zweimal scheiterndes Schreiben, neu eingehängte Komponente, Nachholen beim Einschalten.

## TUEREN-2. P2 · Der Test zu REL-31 belegt den Abstand nicht, den sein Name nennt

**Stelle:** `tests/unit/renderer/src/components/sessions/RemoteControl.test.ts`

**Vorschlag:** Den Namen auf die gemeinsame Zeile kürzen. Ohne `gap: 8px` bleibt alles grün.

## STUDIO-1. P2 · „Gesendet“ mit rotem „Nicht mehr da“ an derselben Zeile

**Stelle:** `src/renderer/src/components/studio/StudioHandoffStrip.vue:46-49`; `src/renderer/src/stores/studio-handoffs.ts:91-99`

**Befund:** Fällt „Zurückhalten“ genau in das Senden, bleibt der Grund stehen, obwohl der Auftrag hinausging. Nachgestellt in beiden Reihenfolgen, sehr selten, ohne Folgen für den Versand.

**Vorschlag:** Den Grund nur zeigen, solange der Auftrag noch in dem Zustand ist, in dem er entstand. Nur in `apply` zu leeren reicht nicht, wenn der Stand vor der Antwort kommt.
