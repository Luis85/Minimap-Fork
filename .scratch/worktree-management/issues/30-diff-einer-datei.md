---
stage: build
---

# 30: Diff einer Datei aus der Worktree-Ansicht

**What to build:** Ein Klick auf eine geänderte oder offene Datei in der Ansicht eines Worktrees öffnet die Datei, ein Zeichen am Ende ihres Namens ihren Diff in voller Größe, mit Rückweg zur Ansicht; beide Dateilisten lassen sich filtern.

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Entscheidungen Q49, Q50, Q53, Q54, Q56; Befehle in [ADR 0016](../../../docs/adr/0016-git-nur-fuer-worktrees.md), Ergänzung vom 14. Dezember 2026.

## Abnahmekriterien

- [ ] Port-Befehl `fileDiff` (Name am Port) nach ADR 0016: committete Datei `<basis>...<branch>` im Hauptordner (bei Umbenennung beide Pfade), offene Änderung gegen `HEAD` im Ordner des Worktrees, nicht verfolgte Datei direkt gelesen, ohne `git`. Nur Pfade aus der Liste der Ansicht; andere lehnt der Hauptprozess mit geschlossenem Grund ab.
- [ ] Leser des Diffs in `src/shared/git/` mit Aufzeichnungen unter `fixtures/git/`, Ergebnis mit geschlossenen Gründen, Vertrag mit Valibot; Binärdatei als Wort, Ausgabe begrenzt (Zeilen und Bytes) mit einem Wort für den Rest.
- [ ] Klick auf die Zeile öffnet die Datei wie nach Q35 (Vorschau in der Umgebung, sonst Programm des Systems, gelöschte nichts); das Zeichen ± am Ende des Namens (Knopf, Name „Diff von <Pfad>“) öffnet den Diff (Q53).
- [ ] Der Pfad einer gelöschten Datei steht durchgestrichen und gedämpft, das Wort „gelöscht“ bleibt (Q56).
- [ ] Suchfeld „Dateien filtern“ über beiden Dateilisten nach Q54, im Stil der App (`.search-field`, Feld aus `styles/fields.css`, Breite wie in `BoardFilters.vue`): Pfad und alter Pfad, über alle Einträge, Zahl „n von m“, „Keine Treffer“; nicht gemerkt.
- [ ] Element-Detail wie bei Dateien: Rückweg „◀ <Worktree>“ (Fokus danach auf der Datei in der Liste), Kopf mit Pfad (`alt → neu`), Art als Wort, Zeilen dazu und weg, Vergleich (`Branch ← Basis` oder „Offene Änderungen“), „Datei öffnen“ leise als Nebenaktion (nicht bei gelöschten); in der Vorschau einer Datei aus der Liste steht „Diff“.
- [ ] Einheitlicher Diff in Mono mit Zeilennummern alt und neu und +/−; Farben wie in der Git-Leiste (`--diff-removed-bg`, `--diff-added-bg`), kein neuer Token; DESIGN.md nennt die Ausnahme (Q50).
- [ ] Gelesen beim Öffnen und bei jeder Meldung des Beobachters, solange der Diff offen ist; nie in eigenem Abstand.
- [ ] Unit-Tests für Leser, Adapter, Hauptprozess, Route und Komponente; ein E2E-Fall.

## Comments

**2026-12-15:** Gebaut in Welle 3 (a58231386, 3fa5e236a, e51d6beaf), Prüfung am Ende. Der Hauptprozess liest seine Liste frisch und nimmt nur Pfade daraus an. Der Beobachter meldet nur geänderte Listen: Ändert sich nur der Inhalt einer schon geänderten Datei, lädt der offene Diff nicht neu. Der Test gegen Datei-Symlinks wird unter Windows übersprungen.

**2026-12-15:** Vorgemerkte Umbenennungen vergleicht der Diff jetzt mit beiden Pfaden (1a1e25eb6, ADR 0016 angepasst).
