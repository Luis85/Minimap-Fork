# 35: Workflow-Knoten, Prompttexte und Zusatzargumente nehmen die eine Ersetzung

**What to build:** Die Prompt-Knoten der Workflows (`shared/workflows/bindings.ts`, `main/workflows/interactive/index.ts:49-56`, `renderer/src/workflows/forms.ts:60-75`), die Prompttexte des Katalogs (15) und Zusatzargumente und Zusatzvariablen (08) gehen durch `substitute`.

**Type:** task

**Blocked by:** 08, 15, 33, 34

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Workflow-Knoten behalten den Namensraum `quelle.feld` und „unbekannt → kein Start“, über einen Resolver für `start.*` und `vars.*`; Vorschau und Start nehmen dieselbe Funktion.
  - Prüfung: standard · bestehende Tests der Workflows grün · manual
- [ ] Prompttexte füllen ihre Platzhalter über `substitute`; die Sperre der Platzhalter aus 15 bleibt.
  - Prüfung: standard · wörtliche Tests aus 14 ohne Unterschied · manual
- [ ] Zusatzargumente und Zusatzvariablen füllen nur `projekt`, `umgebung`, `branch`, `base`, `anbieter`, `modell`, `datum`, `sprache` (`uses` `cli`, Q17); Variablen aus Ticket oder Feature bleiben dort als Text stehen; die Vorschau des Aufrufs zeigt den gefüllten Wert.
  - Prüfung: standard · Test: `{{umgebung}}` gefüllt, `{{ticket-titel}}` bleibt stehen · manual

## Comments

- 2026-12-22 (Umsetzung, Writer): Ein Durchgang `replaceOnce` (`shared/template-variables/replace.ts`) trägt `substitute`, `fillPlaceholders` und das neue `fillReferences` (`shared/workflows/bindings.ts`); Vorschau (`forms.ts`) und Start (`interactive/index.ts`) der Workflow-Knoten nehmen `fillReferences` mit eigenem Resolver, `quelle.feld` und „unbekannt → kein Start“ bleiben. Prompttexte gehen bewusst nicht über das Verzeichnis (`substitute`), sondern über denselben Durchgang mit ihren gesperrten Namen: `name`, `column`, `file`, `datei` kollidieren sonst mit Vorlagenvariablen; Aufzeichnungen unter `fixtures/prompts/` unverändert. Acht Variablen haben `uses` `cli`; `composeCall` füllt Zusatzargumente und Zusatzvariablen mit `PerCall.template` (`shared/cli-calls/template.ts`) und prüft danach, ohne Kontext bleiben sie wörtlich. Den Kontext geben `fillStartInput` (als `StartInput.template`) an `claude --bg`, `claude.terminal` und `agy -i` und die Route der Vorschau (Umgebung des Fensters; Branch, Basis, Modell als `<branch>`, `<base>`, `<model>`). Offen: Claude-Chat, Agenten-Turn, Codex und die Turns von Antigravity bekommen noch keinen Kontext (dort bleiben Zusatzargumente wörtlich); ein Zusatzargument, das nur aus einer leeren Variable besteht (kein Modell, detached HEAD), weist den Start mit `value-invalid` ab.
