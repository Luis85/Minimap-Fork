# 59: Ein Ordner je Kern-Erweiterung: erzeugte Verzeichnisse statt vier Listen

**What to build:** Eine neue Kern-Erweiterung braucht einen Ordner statt drei Teilen und vier Listeneinträgen: Die Verzeichnisse der Kern-Erweiterungen je Prozess werden erzeugt und eingecheckt (E140).

**Type:** task

**Blocked by:** 57, 58, 93, 74, 75, 86, 87, 69

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 140

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste; die Liste fällt in 93. Offene Frage (F4 der [Erhebung zu den offenen Pull Requests](../../architecture/research/einordnung/i-ueberschneidung-prs.md)): Pull Request #357 lässt Komponenten, Stores und Composables flach und begrenzt sie über Zonen (seine Entscheidungen 4 und 6); sein Ticket 26 trägt 15 Erweiterungen in die vier Listen ein. Empfehlung der Erhebung: ein Ordner für Daten- und Haupt-Teil, der Fenster-Teil bleibt, wo #357 ihn hinlegt; das Kriterium zum Beispiel-Plugin gilt dann für diese zwei Teile.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien dieses Tickets werden nach der Überarbeitung des Entwurfs berichtigt.

## Abnahmekriterien

- [ ] `npm run plugins:build` erzeugt die vier Verzeichnisse (`corePlugins`, `corePluginsWithContract`, `mainPlugins`, `rendererPlugins`) aus den Ordnern der Erweiterungen; ein Lint-Test vergleicht den eingecheckten Stand, wie bei `diagrams.mjs`.
  - Prüfung: standard · Lint-Test mit gutem und schlechtem Fall · manual
- [ ] Die Reihenfolge (Rang der Interzeptoren, Reihenfolge im Fenster) steht als Zahl in den Daten der Erweiterung und ist dieselbe wie vorher.
  - Prüfung: standard · Test vergleicht die erzeugte Reihenfolge mit der heutigen · manual
- [ ] `scripts/quality/plugin-removal.json` entsteht aus dem Ordner; die Probe „Entfernen“ läuft für jede Erweiterung.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Kennung aus `--list` · manual
- [ ] Ein Beispiel-Plugin in einem einzigen Ordner wird ohne weiteren Listeneintrag geladen.
  - Prüfung: review · Test mit einem Plugin unter `fixtures/` · manual
- [ ] `docs/architecture.md` und `docs/howto/neue-kern-erweiterung.md` sind nachgezogen.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments
