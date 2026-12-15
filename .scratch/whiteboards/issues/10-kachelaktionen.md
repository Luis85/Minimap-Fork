# 10: Schnellaktionen und Kontextmenü

**What to build:** Aktive Kacheln bieten Anheften, Bearbeiten und Duplizieren direkt an. Weitere Aktionen stehen im Kontextmenü der App.

**Type:** task

**Blocked by:** 03, 05, 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Pin ist ohne Hover erreichbar. Die Symbolknöpfe haben zugängliche Namen und öffnen beim Betätigen nicht versehentlich das Board. Duplizieren fragt nach Name und Gruppe.
- [ ] Auslassungspunkte, Rechtsklick und Umschalt+F10 öffnen dasselbe Menü innerhalb der Fenstergrenzen. Pfeiltasten navigieren, Escape schließt und gibt den Fokus zurück.
- [ ] Aktionen für Öffnen, Bearbeiten, Reihenfolge, Übertragung und Archiv sind gruppiert. Unmögliche Verschiebungen sind deaktiviert.
- [ ] Vorlagen und archivierte Boards zeigen ihre eigenen Aktionen. Lange Namen und Vorschauen überdecken die Knöpfe nicht.

## Comments

[Kontextmenü](../prototype/bibliothek/clickdummy.html#menu) · [Bestehende Komponente](../../../src/renderer/src/components/ui/ContextMenu.vue)
