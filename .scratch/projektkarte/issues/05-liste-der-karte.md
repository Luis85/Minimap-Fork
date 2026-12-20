# 05: Liste der Karte

**What to build:** Der Umschalter Karte | Liste auf der Seite Projektkarte; die Liste ist eine Baumtabelle (Idee › Feature › Ticket › Session › abgezweigte Session, Worktree und Pull Request als Spalten) mit derselben Auswahl wie die Karte.

**Type:** task

**Plan:** Entscheidung 17 der [Spec](../spec.md); `prototype/projektkarte/KarteListe.vue`.

**Blocked by:** 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `role="treegrid"` mit einem Tabstopp: hoch und runter durch die Zeilen, rechts auf oder hinein, links zu oder hinaus, Enter wählt; Ebene und auf/zu werden angesagt.
  - Prüfung: critical · Komponententest: Rollen, `aria-level`, `aria-expanded`, Tasten · manual
- [ ] Auswahl und Zoom gelten in Karte und Liste gleich; der Umschalter ist gemerkt je Ordner.
  - Prüfung: standard · Wechsel mit gewählter Session · studio
- [ ] Gefaltetes wie auf der Karte („12 erledigt“, „n beendet“, „n verworfen“).
  - Prüfung: standard · Lastdaten · studio

## Comments

- Manuelle Prüfung durch den Nutzer nach dem Bau: ein Durchgang mit VoiceOver oder NVDA.

- 2026-12-20: Aus dem Grilling (Entscheidung 17).
- 2026-12-20: Übergabe an den Autopilot.
