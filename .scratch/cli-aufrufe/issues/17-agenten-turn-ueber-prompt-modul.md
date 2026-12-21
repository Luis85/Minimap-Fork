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
- [ ] Mit App-Sprache `de` geht die deutsche Fassung ans Modell, als sichtbarer Unterschied der Aufzeichnung im selben Commit; das Modell wird weiter angewiesen, in der Sprache des Nutzers zu antworten. Vorher ist die offene Frage der Spec zur Sprache der Turn-Texte beantwortet.
  - Prüfung: review · Unterschied der Aufzeichnung im Commit · manual

## Comments
