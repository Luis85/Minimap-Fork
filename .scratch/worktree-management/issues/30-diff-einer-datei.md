# 30: Diff einer Datei aus der Worktree-Ansicht

**What to build:** Ein Klick auf eine geänderte oder offene Datei in der Ansicht eines Worktrees öffnet ihren Diff in voller Größe, mit Rückweg zur Ansicht.

**Type:** task

**Blocked by:** 29

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Abschnitt „Neuordnung der Ansicht (Recherche und Clickdummy, 2026-12-14)“; [Clickdummy](../prototype/worktree-ansicht/README.md) (Ticket 27); [Informationsarchitektur](../research/worktree-ansicht-redesign/informationsarchitektur.md). Entscheidungen Q49, Q50; Befehle in [ADR 0016](../../../docs/adr/0016-git-nur-fuer-worktrees.md), Ergänzung vom 14. Dezember 2026.

## Abnahmekriterien

- [ ] Port-Befehl `fileDiff` (Name am Port) nach ADR 0016: committete Datei `<basis>...<branch>` im Hauptordner (bei Umbenennung beide Pfade), offene Änderung gegen `HEAD` im Ordner des Worktrees, nicht verfolgte Datei direkt gelesen, ohne `git`. Nur Pfade aus der Liste der Ansicht; andere lehnt der Hauptprozess mit geschlossenem Grund ab.
- [ ] Leser des Diffs in `src/shared/git/` mit Aufzeichnungen unter `fixtures/git/`, Ergebnis mit geschlossenen Gründen, Vertrag mit Valibot; Binärdatei als Wort, Ausgabe begrenzt (Zeilen und Bytes) mit einem Wort für den Rest.
- [ ] Element-Detail wie bei Dateien: Rückweg „◀ <Worktree>“ (Fokus danach auf der Datei in der Liste), Kopf mit Pfad (`alt → neu`), Art als Wort, Zeilen dazu und weg, Vergleich (`Branch ← Basis` oder „Offene Änderungen“), „Vorschau“ leise als Nebenaktion (nicht bei gelöschten).
- [ ] Einheitlicher Diff in Mono mit Zeilennummern alt und neu und +/−; entfernte Zeilen `--red-bg`, hinzugefügte neuer Token `--green-bg` (`#1b2924`) in `tokens.css`; DESIGN.md nennt die Ausnahme (Q50).
- [ ] Gelesen beim Öffnen und bei jeder Meldung des Beobachters, solange der Diff offen ist; nie in eigenem Abstand.
- [ ] Unit-Tests für Leser, Adapter, Hauptprozess, Route und Komponente; ein E2E-Fall.

## Comments
