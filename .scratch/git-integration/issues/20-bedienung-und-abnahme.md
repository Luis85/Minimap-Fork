---
stage: build
---

# 20: Bedienung und unabhängige Abnahme der Git-Leiste

**What to build:** Referenz aus PR #56 und genehmigte Änderungen D23–D36 vergleichen, Handbuch und Entscheidungen abgleichen. Technische Abnahme, Bedienvergleich und Freigabe zur Veröffentlichung getrennt bewerten.

**Type:** task

**Blocked by:** 14, 15, 16, 19

**Status:** claimed

## Abnahmekriterien

- [ ] Die unabhängige Prüfung formuliert ihre Sollfälle vor Einsicht in die Änderungen. Abweichungen sind nachvollziehbar.
- [ ] Die fünf Ausgangsansichten sind in Deutsch und Englisch mit beiden Fenstergrößen, schmaler Leiste und beiden Systemeinstellungen für das Farbschema geprüft.
- [ ] Tastatur, Maus, Fokus, Scrollstand und Fehler sowie weitere Zustandswechsel sind geprüft und Grenzen ausgewiesen.
- [ ] README, PRODUCT, Git-Spezifikationen, ADRs und beide Sprachkataloge beschreiben die aktuellen Bedienwege.
- [ ] Browser, Electron, Git und Qualitätsprüfungen sind auf einem festgehaltenen Quellstand ausgewertet. Fehlende Plattform- und CI-Nachweise sind ausdrücklich benannt.
- [ ] Git verwendet die rechte Seitenleiste einschließlich Breite und Schublade. Beim Wechsel bleiben angedockte Terminals und die Auswahl der Studio-Rückmeldungen erhalten.

## Comments

Die Freigabe zur öffentlichen Auslieferung umfasst zusätzliche Nachweise und ist nicht Teil dieser technischen Abnahme.

15.12.2026 · Während des ersten Gesamtlaufs kam die Vorgabe hinzu, Git im gemeinsamen rechten Seitenbereich zu zeigen. Der noch auf einen eigenen Größenregler ausgelegte Test schlug in `npm run check` fehl. Nach dem Befund wurde der überholte Vitest-Lauf vorzeitig beendet und die Prüfung auf der neuen Basis wiederholt.

```text
FAIL |dom| tests/unit/renderer/src/components/frame/SidebarResizer.test.ts
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times
```

Der neue Test bedient den gemeinsamen Regler. Beim ersten fokussierten Durchgang für den Dokumentfokus fehlte ein aktives Feld. Nach Aufbau eines Felds bestanden die neun Fälle der Datei.

```text
tests/unit/renderer/src/stores/git-bar.test.ts(133,15): error TS2345: Argument of type 'string | undefined' is not assignable to parameter of type 'string'.
AssertionError: expected true to be false
```
