# 02: Wählen statt Lenken: Verhaltensmodell und freie Schleife

**What to build:** Trägt die Trennung „Behavior Tree oder GOAP wählt den nächsten Auftrag, das Modell löst ihn frei“ die Fälle aus agents-actors-and-personas/49, ohne dass das Verhaltensmodell in den Turn eingreift?

**Type:** research

**Blocked by:** 01

**Status:** needs-triage

[Spannungsfeld](../research/freehand/uebernahme.md#spannungsfeld-freehand-gegen-behavior-tree-und-goap) · [agents-actors-and-personas/49](../../agents-actors-and-personas/issues/49-verhaltenssteuerung.md) · [agents-actors-and-personas/58](../../agents-actors-and-personas/issues/58-agent-editor.md) · [Verhalten und Planung](../../agents-actors-and-personas/specs/agent-runtime.md#verhalten-und-planung)

## Abnahmekriterien

- [ ] Die aufgezeichnete Folge aus Ticket 49 (Auswahl, Zielwechsel, Rückfrage, abgelehnter Vorschlag, Rechteentzug) ist mit H1 durchgespielt. Jede Entscheidung fällt zwischen zwei Läufen, oder der Fall ist als Gegenbeispiel festgehalten.
  - Prüfung: review · Tabelle Fall → Entscheidungspunkt → Ebene · manual
- [ ] Der Aktionsraum des Verhaltensmodells ist als Liste benannt: Auftrag, Agent, Rolle, Ausschnitt, Grenzen, Zeitpunkt. Freigaben und Inhalte eines Turns gehören nicht dazu.
  - Prüfung: standard · Liste steht in der Spec · manual
- [ ] H2 (Struktur je Modellstufe) ist als Experiment für den Harness-Prüfstand formuliert oder begründet verworfen.
  - Prüfung: standard · Verweis auf harness-evaluation/02 · manual
- [ ] Das Ergebnis ist mit Ticket 49 abgestimmt. Es entsteht kein zweiter Vergleich daneben.
  - Prüfung: review · Kommentar in 49 verweist hierher · manual

## Comments
