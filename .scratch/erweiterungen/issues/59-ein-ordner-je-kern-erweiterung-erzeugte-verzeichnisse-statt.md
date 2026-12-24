# 59: Ein Ordner je Kern-Erweiterung: erzeugte Verzeichnisse statt vier Listen

**What to build:** Eine neue Kern-Erweiterung braucht einen Ordner für Daten und Haupt-Teil statt vier Listeneinträgen; der Fenster-Teil bleibt im Renderer (E182). Die Verzeichnisse der Kern-Erweiterungen je Prozess werden erzeugt und eingecheckt (E140).

**Type:** task

**Blocked by:** 57, 58, 93, 74, 75, 86, 87, 69

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 140, 182

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste; die Liste fällt in 93. Entschieden mit E182 (Frage F4 der [Erhebung zu den offenen Pull Requests](../../architecture/research/einordnung/i-ueberschneidung-prs.md)): Der Ordner trägt Daten und Haupt-Teil; der Fenster-Teil bleibt im Renderer, wo Pull Request #357 ihn hinlegt.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `npm run plugins:build` erzeugt die vier Verzeichnisse (`corePlugins`, `corePluginsWithContract`, `mainPlugins`, `rendererPlugins`) aus den Ordnern der Erweiterungen; ein Lint-Test vergleicht den eingecheckten Stand, wie bei `diagrams.mjs`.
  - Prüfung: standard · Lint-Test mit gutem und schlechtem Fall · manual
- [ ] Die Reihenfolge (Rang der Interzeptoren, Reihenfolge im Fenster) steht als Zahl in den Daten der Erweiterung und ist dieselbe wie vorher.
  - Prüfung: standard · Test vergleicht die erzeugte Reihenfolge mit der heutigen · manual
- [ ] `scripts/quality/plugin-removal.json` entsteht aus dem Ordner; die Probe „Entfernen“ läuft für jede Erweiterung.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Kennung aus `--list` · manual
- [ ] Ein Beispiel-Plugin, dessen Daten und Haupt-Teil in einem einzigen Ordner liegen, wird ohne weiteren Listeneintrag geladen; sein Fenster-Teil liegt im Renderer (E182).
  - Prüfung: review · Test mit einem Plugin unter `fixtures/` · manual
- [ ] Kein Haupt-Teil erreicht den Kern außerhalb von Diensten, Ports und Operationen: Die neun Ports der Interaktionen, `bindGit`, `openMonitor` und die direkten Importe sind weg, und die Grenze aus 93 gilt für jeden erzeugten Eintrag (E140).
  - Prüfung: critical · `npm run check:push -- --voll` ohne Befund an der Grenze; Regeltest mit einer Erweiterung unter `fixtures/`, die den Kern direkt importiert · manual
- [ ] `docs/architecture.md` und `docs/howto/neue-kern-erweiterung.md` sind nachgezogen.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments
