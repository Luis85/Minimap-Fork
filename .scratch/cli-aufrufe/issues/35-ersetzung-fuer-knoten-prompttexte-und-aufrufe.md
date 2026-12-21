# 35: Workflow-Knoten, Prompttexte und Zusatzargumente nehmen die eine Ersetzung

**What to build:** Die Prompt-Knoten der Workflows (`shared/workflows/bindings.ts`, `main/workflows/interactive/index.ts:49-56`, `renderer/src/workflows/forms.ts:60-75`), die Prompttexte des Katalogs (15) und, nach der Entscheidung aus 33, Zusatzargumente und Zusatzvariablen (08) gehen durch `substitute`.

**Type:** task

**Blocked by:** 08, 15, 33, 34

**Status:** needs-triage

## Abnahmekriterien

- [ ] Workflow-Knoten behalten den Namensraum `quelle.feld` und „unbekannt → kein Start“, über einen Resolver für `start.*` und `vars.*`; Vorschau und Start nehmen dieselbe Funktion.
  - Prüfung: standard · bestehende Tests der Workflows grün · manual
- [ ] Prompttexte füllen ihre Platzhalter über `substitute`; die Sperre der Platzhalter aus 15 bleibt.
  - Prüfung: standard · wörtliche Tests aus 14 ohne Unterschied · manual
- [ ] Zusatzargumente und Zusatzvariablen füllen nur Variablen mit `uses` `cli`; Inhalte aus Tickets erscheinen dort nie; die Vorschau des Aufrufs zeigt den gefüllten Wert.
  - Prüfung: standard · Test: `{{umgebung}}` gefüllt, `{{ticket-titel}}` bleibt stehen · manual

## Comments
