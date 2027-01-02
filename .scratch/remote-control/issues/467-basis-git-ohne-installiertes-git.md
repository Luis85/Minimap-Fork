# 467: Ohne installiertes Git arbeitet Minimap mit einem mitgelieferten Git

**What to build:** Findet Minimap kein nutzbares Git, übernimmt `isomorphic-git` die Grundfunktionen: Repository anlegen, Änderungen sehen, committen, Branches, Verlauf und Zusammenführen. Ist Git installiert, bleibt alles wie heute.

**Type:** task

**Status:** needs-triage

Meldung: FB-168 · Verwandt: 468 (Basisablauf), 469 (lokaler Stand zuerst), 338 (neues Projekt anlegen), git-integration/12 (Git-Voraussetzung), architecture/130 (Git als feste Kern-Erweiterung)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „wenn der user kein git installiert hat soll https://isomorphic-git.org/ als fallback zum einsatz kommen.“

**Nutzen:** Minimap installieren und loslegen, ohne vorher etwas anderes einzurichten.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- [ADR 0024](../../../docs/adr/0024-git-voraussetzung.md) setzt ein installiertes Git ab 2.45 voraus. Fehlt es, sind neue Agentenaufträge, die Projekteinrichtung und Git-Befehle gesperrt. Dieser Wunsch ändert die Entscheidung und braucht einen neuen ADR.
- ADR 0024 schließt auch ein automatisches `git init` aus. Ein Repository entsteht daher nur, wenn der Nutzer es ausdrücklich anlegt.
- Alle Git-Aufrufe liegen in `src/main/adapters/git-cli`, hinter Ports in `src/main/ports`. Ein zweiter Adapter ist damit denkbar. Ob die Ports dafür genügen, ist nicht geprüft.
- `isomorphic-git` 1.47.2: MIT-Lizenz, reines JavaScript, rund 5 MB entpackt.
- Seine [Befehlsliste](https://isomorphic-git.org/docs/en/alphabetic) enthält init, add, commit, branch, checkout, status, log, merge, stash, clone, fetch, pull und push. Befehle für Worktrees und Rebase fehlen.
- Laut Dokumentation von [merge](https://isomorphic-git.org/docs/en/merge) scheitert das Zusammenführen bei mehreren möglichen gemeinsamen Vorgängern. Ein unfertiges lässt sich nicht abbrechen.

**Vermutet**, in der Probe zu klären: kein Zugriff über SSH, keine Hooks, keine Signaturen aus der Git-Konfiguration des Nutzers, langsamer bei großen Repositories.

## Entscheidung

Der Nutzer am 30.12.2026 („accepted“ zur Empfehlung): Mehrere Sessions gleichzeitig in eigenen Worktrees gehören nicht zum Basisablauf. Ohne installiertes Git arbeitet man in einem Ordner mit Branches. Für Worktrees nennt Minimap den Grund und den Weg zur Installation.

## Abnahmekriterien

- [ ] Vor dem Bau: Ein Vergleich stellt `isomorphic-git` und ein vollständiges mitgeliefertes Git (etwa über `dugite`) gegenüber: Größe der App, Lizenz, Sicherheitsupdates, Worktrees, Hooks, SSH, Signaturen und Prüfaufwand für einen zweiten Weg. Der Nutzer entscheidet danach; sein Wunsch ist `isomorphic-git`.
  - Prüfung: review · Bericht · Nutzer
- [ ] Der Vergleich hält je KI-Anbieter und System fest, ob dessen Programm selbst ein installiertes Git erwartet und ob ihm ein mitgeliefertes genügt.
  - Prüfung: review · Bericht mit Belegen · manual
- [ ] Vor dem Bau: Eine Probe hält je Git-Funktion von Minimap fest, ob `isomorphic-git` sie kann, nicht kann oder anders ausführt, mit Zeiten für Status und Verlauf an einem kleinen und einem großen Repository. Der ADR dazu ersetzt die betroffenen Teile von ADR 0024.
  - Prüfung: critical · Bericht und ADR · Nutzer
- [ ] Ohne installiertes Git gehen Repository anlegen, Änderungen sehen, vormerken, committen, Branch anlegen und wechseln, Verlauf lesen und lokal zusammenführen.
  - Prüfung: critical · Integrationstest mit leerem `PATH` · manual
- [ ] Beide Wege erzeugen gewöhnliche Repositories: Was der eine schreibt, liest der andere, und `git fsck` meldet keinen Fehler. Das gilt auch für Zeilenenden, Dateirechte und ignorierte Dateien.
  - Prüfung: critical · Vertragstest gegen beide Adapter · manual
- [ ] Ist ein nutzbares Git installiert, wird immer dieses verwendet. Der Wechsel geschieht nie während einer laufenden Git-Aktion.
  - Prüfung: critical · Unit- und Integrationstest · manual
- [ ] Ein vorhandenes, aber zu altes Git zählt als nicht nutzbar. Minimap nennt den Grund und arbeitet mit dem mitgelieferten weiter.
  - Prüfung: review · Unit-Test · manual
- [ ] Verlangt ein Repository etwas, das der Ersatz nicht einhält, etwa Hooks, Signaturen oder verknüpfte Worktrees, schreibt Minimap dort nicht und nennt den Grund.
  - Prüfung: critical · Integrationstest je Fall · manual
- [ ] Lässt sich ein Zusammenführen nicht automatisch lösen, bleiben Dateien, Index und Branch unverändert.
  - Prüfung: critical · Integrationstest · manual
- [ ] Funktionen, die ein installiertes Git brauchen, sind sichtbar gesperrt, mit Grund und Weg zur Installation. Die Einstellungen zeigen, welches Git gerade arbeitet.
  - Prüfung: standard · Komponententest · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Auf Wunsch der Projektleitung den Vergleich mit einem vollständigen mitgelieferten Git und die Frage zu den KI-Programmen ergänzt. Nach 0.1.0, nach der Liste aus 469. Die übrigen Kriterien gelten für `isomorphic-git` und werden nach der Entscheidung angepasst.
