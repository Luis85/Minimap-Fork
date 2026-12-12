---
stage: build
---

# 58: Abschnitte ein- und ausklappen

**What to build:** Überschriften erhalten Aktionen für Faltung, Kopie und Quelltextsprung.

**Type:** task

**Blocked by:** 57

**Status:** ready-for-agent

M3 · Navigation · [Spezifikation, Q26, Q27, Q72](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Einzeln, vollständig und bis zur Ebene falten. Verborgene Abschnitte zählen und den Zustand je Datei merken.
- [ ] Geschachtelte Überschriften per Tastatur bedienen. Abschnittskopie enthält verborgene Inhalte und Sprünge öffnen die Vorfahren.

## Comments

- 227344c0a gebaut in Welle 6, Prüfung am Ende.
- c42acf069 behebt TS2339 aus dem gemeinsamen Typcheck für EnvironmentView.drawer.test.ts:119. Die 16 Drawer-Tests, 12 Einstellungstests und beide Chromium-Prüfungen bestanden.
