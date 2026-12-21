# 17: Agenten-Turn über das Prompt-Modul

**What to build:** Die Entscheidung des Agenten-Turns (`PROVIDER_CONTEXT`, `DECISION_JSON` in `adapters/turn-stream.ts`) kommt aus dem Katalog; Claude (stdin) und `agy` (`--print=`) nehmen dieselbe Zusammensetzung mit dem Schutzsatz.

**Type:** task

**Blocked by:** 13, 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `turn.decision` in de und en im Katalog; `DECISION_JSON` geht als gesperrtes Schema mit `ComposedInput.schema` an den Aufruf.
  - Prüfung: standard · wörtliche Tests de und en; en ohne Unterschied zur Aufzeichnung · manual
- [ ] `formatTurnPrompt` ist entfernt; Kürzen über den Schutzsatz (Kopf, Ende, `[…]`); der Test aus 13 bleibt grün.
  - Prüfung: standard · Test aus 13 grün · manual
- [ ] Mit App-Sprache `de` geht die deutsche Fassung ans Modell, als sichtbarer Unterschied der Aufzeichnung im selben Commit; das Modell wird weiter angewiesen, in der Sprache des Nutzers zu antworten. Das gilt auch für Agenten-Turn und Inbox (Q14).
  - Prüfung: review · Unterschied der Aufzeichnung im Commit · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): Neu `src/shared/prompts/compose.ts`: `ComposedInput { kind, value, schema? }` mit den Arten der Spec, `PromptText` (wirksamer Text je Kennung), `defaultPromptText` (englische Vorgabe ohne Dienst), `DECISION_JSON` (aus `adapters/turn-stream.ts` hierher, gesperrt: kein Teil eines überschreibbaren Texts, in jeder Sprache gleich) und `composeTurnPrompt(prompt, decision, 'stdin-text' | 'argument')`: `turn.decision` + `\n\n` + Prompt durch den Schutzsatz (`guardText`, 64 KiB in Bytes, `clip`, Steuerzeichen `strip`), Ergebnis mit `schema`. `formatTurnPrompt`, `PROVIDER_CONTEXT` und `DECISION_JSON` sind aus `turn-stream.ts` entfernt. Claude (`claude-provider/turns.ts`) nimmt `composed.value` als stdin und `composed.schema` an der bisherigen Stelle von `--json-schema`; `agy` (`gemini-provider/turns.ts`) `--print=${value}` und `--json-schema=${schema}`; Reihenfolge der Argumente unverändert; ein abgewiesener Prompt ergibt `invalid-input` vor `started`. Der Test aus 13 steht mit denselben Erwartungen in `tests/unit/shared/prompts/compose.test.ts` (die alte Datei `tests/unit/main/adapters/turn-stream.test.ts` ist weg, weil die Funktion weg ist). Verhaltensänderung neben dem Wortlaut: Steuerzeichen (NUL, C1, einzelnes `\r`) werden jetzt entfernt und `\r\n` wird `\n`; bisher ging der Text roh durch (als Argument von `agy` wäre NUL ein Fehler beim Start). Abgelehnt wird nichts, damit kein heute laufender Turn scheitert. Wiring: Der Dienst `createPrompts` entsteht jetzt einmal im Zusammenbau (`src/main/app/prompt-parts.ts`, `settingsParts`: Einstellungen, Sprache, Prompttexte; `compose.ts` bleibt bei 400 Zeilen), geht als `prompts` in die Routen (`RouteDependencies`, `all.ts` baut keinen eigenen mehr) und als Thunk `prompts` an `AppParts.logged` (optional, sechster Parameter); `host-parts.ts` gibt `promptText` an `claudeProvider` und `geminiProvider`, die ihn an die Turns reichen. Ohne Dienst (E2E-Einstiege, Fakes) gilt die englische Vorgabe. Wortlaut de: `turn.decision` endet jetzt mit „Schreibe den body in der Sprache des Nutzers.“, damit das Modell mit deutscher Anweisung nicht ins Deutsche wechselt (P2, Q14); en unverändert. Aufzeichnungen: `fixtures/prompts/provider-turn/claude-stdin.de.txt` und `agy-print.de.txt` neu (der sichtbare Unterschied), `*.en.txt` und `decision-schema.en.json` Byte für Byte gleich; der Test geht jetzt durch `createPrompts` mit App-Sprache de/en und die echten Turn-Adapter. Die Zeile zum Agenten-Turn in `catalogue-sources.test.ts` ist weg (der Weg ist umgezogen). Inbox: Ihre Zustellung läuft über diese Turns, bekommt also mit `de` die deutsche Entscheidung; der Rahmen der Inbox (Rolle, „Allowed recipients:“) bleibt für 18. Tests: `compose.test.ts` (9), `provider-turn.test.ts` (5), je ein Fall in `claude-provider/agent-provider.test.ts` und `gemini-provider/provider.test.ts` (Dienst bis zum Turn durchgereicht), ein Fall in `app/compose.test.ts` (Thunk an `logged` liefert mit fester Sprache de den deutschen Text).
