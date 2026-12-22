# 28: Entwicklungsmetriken aus GitHub und Git erfassen

**What to build:** `npm run metriken` und ein wöchentlicher Workflow messen Durchlaufzeiten, CI, Ausfälle von main, Releases, Defekte und Coverage je Woche.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `npm run metriken` schreibt JSON und Markdown mit einer Spalte je Woche und ändert nichts auf GitHub.
- [ ] Jede Metrik hat in `docs/metriken.md` Definition und Grenze; nicht Messbares steht mit Grund im Bericht.
- [ ] Der Workflow läuft wöchentlich und von Hand, nur mit Leserechten.
- [ ] Läufe auf main legen die Coverage als Artefakt ab, und der Bericht liest sie.

## Comments
