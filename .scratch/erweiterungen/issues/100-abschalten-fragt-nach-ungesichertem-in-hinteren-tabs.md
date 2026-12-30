---
stage: refine
---

# 100: Das Abschalten einer Erweiterung fragt auch nach Ungesichertem in hinteren Tabs

**What to build:** Schaltet der Nutzer eine Erweiterung ab, fragt Minimap nach ungesicherten Änderungen in allen Tabs, deren Felder dabei schließen. Heute fragt es nur nach denen im vorderen Tab.

**Type:** bug

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9

Gefunden bei der Prüfung von dateien/98, älter als dieses. `panesOfPlugin` in `src/renderer/src/plugins/leaving.ts` nimmt `view.panes`, also die Felder des vorderen Tabs. Geschlossen werden die Felder in allen Tabs (`closeDeletedFiles` in `src/renderer/src/stores/view-panes.ts`). Ein ungesicherter Entwurf in einem hinteren Tab geht dabei ohne Rückfrage verloren. Sehr selten: Es braucht eine geänderte Datei einer Inhaltsart der Erweiterung in einem Tab, der nicht vorn steht.

## Abnahmekriterien

- [ ] Steht in einem hinteren Tab eine ungesicherte Datei der Erweiterung, fragt das Abschalten danach wie im vorderen; nach „Abbrechen“ bleibt die Erweiterung an und der Text offen.
  - Prüfung: critical · Test mit echten Stores und zwei Tabs, für „Speichern“, „Verwerfen“ und „Abbrechen“ · manual
- [ ] Felder mit Dateien anderer Inhaltsarten fragen nicht.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-28: Angelegt nach der Prüfung von dateien/98 durch die Leitung. Ihr Vorschlag: `tabPanes` aus `view-tabs.ts` statt `view.panes`.
