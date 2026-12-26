# 137: Koppeln und Hinweise nach dem Zielbild, alte Stile entfernt

**What to build:** Die letzten Ansichten ziehen um, und die Handyseite hat nur noch ein Design.

**Type:** task

**Blocked by:** 133, 134, 135, 136

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), Z1 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Hinweis“ · [Styleguide](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/styleguide.md)

**Nutzen:** Neue Ansichten haben genau ein Vorbild, und niemand pflegt zwei Sätze Knöpfe.

## Hinweise zum Bau

- „Warten auf den Rechner“ und „Zugriff beendet“ (Z2, Z3) gehören zu #384.
- Ein helles Design gehört nicht dazu.

## Abnahmekriterien

- [ ] Koppeln, „getrennt“ und „neue Fassung“ sehen aus wie in `#Z1` und `#UC11`; Hinweise liegen über allem und lassen sich schließen.
  - Prüfung: review · Bilder · manual
- [ ] Unter `src/renderer/src/phone/` gibt es keine eigenen Knöpfe, Felder und Blätter mehr neben Nuxt UI, außer den im Design-System genannten Ausnahmen.
  - Prüfung: standard · Suche im Quelltext
- [ ] Der Nutzer hat die ganze Seite am eigenen iPhone durchgespielt und angenommen.
  - Prüfung: review · am Gerät · Nutzer
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
