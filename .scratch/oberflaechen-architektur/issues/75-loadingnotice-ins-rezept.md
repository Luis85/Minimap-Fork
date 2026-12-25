# 75: `LoadingNotice` ins Rezept und in `AGENTS.md`

**What to build:** Die Rezepte und `AGENTS.md` nennen `ui/LoadingNotice.vue` als den Weg, einen Ladezustand zu zeigen.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Komponenten-Bibliothek des Rahmens](../specs/komponenten-bibliothek.md) · ohne Gate · Entscheidung 12

Nur Doku: Bestehende Stellen ändert das Ticket nicht.

## Abnahmekriterien

- [ ] `docs/howto/ansicht-im-hauptbereich.md` und `docs/howto/dialog.md` nennen `ui/LoadingNotice.vue` für den Ladezustand.
  - Prüfung: standard · Beide Rezepte nennen die Komponente · manual
- [ ] `AGENTS.md` nennt die Komponente unter „Conventions“ in einem Satz.
  - Prüfung: standard · Satz steht dort; die Tests, die `AGENTS.md` lesen, sind grün · test
- [ ] Der Kommentar nennt den Ausgangswert mit Befehl und Datum: Dateien, die einen Ladezustand ohne die Komponente zeigen.
  - Prüfung: standard · Befehl und Zahl im Kommentar · manual
- [ ] Kein Code unter `src/` ist geändert.
  - Prüfung: standard · `git diff main --stat -- src` ist leer · test

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „Komponenten-Bibliothek des Rahmens“.
- 2026-12-25, Ausgangswert am Stand `ddca2ee20`, gezählt mit `node .scratch/oberflaechen-architektur/research/ladezustaende.cjs`: 92 Dateien zeigen einen Ladezustand ohne `LoadingNotice` (79 Ladetexte in 76 Dateien, 17 Kreise in 16 Dateien), 1 davon nutzt sie an anderer Stelle; `LoadingNotice` steht 38-mal in 37 Dateien außerhalb von `components/ui/`. Am Stand der Bestandsaufnahme (`73768dd24`) trifft das Skript deren Ladetexte (77 in 74 Dateien); Kreise zählt es 17 statt 19, weil es gebundene Klassen (`:class`, zweimal in `start/StartPage.vue`) auslässt. Ein Ladetext ist am Namen im Ausdruck erkannt (Heuristik, Größenordnung); unter den Kreisen sind auch solche in Knöpfen und Zeilen.
