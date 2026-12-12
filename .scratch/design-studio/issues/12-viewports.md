# 12: Viewports

**What to build:** An Fläche anpassen, Desktop, Tablet, Mobil und eigene Größe, die die Layoutbreite der Seite tatsächlich ändern.

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Bezug: [Spec](../spec.md) (S6), [Konzept](../specs/design-studio.md), [Spike 03](../research/spikes/03-webcontentsview-cdp.md) Messung 1 und „Folgen für die Tickets 09–14“.

## Abnahmekriterien

- [ ] Presets und eigene Größe 320–1920 × 320–1440 wirken auf Media Queries: `innerWidth` des Gastes ist die gewählte Breite, ein Media-Query-Paar bei 600 px schaltet bei 390 und zurück bei 1245 (Fixture, E2E).
- [ ] Ist das Preset breiter als die Fläche, zeigt die skalierte Vorschau die volle Layoutbreite verkleinert (über `Emulation.setDeviceMetricsOverride` oder `setZoomFactor` am Gast) und nennt ihren Maßstab als Zahl; Media Queries sehen weiter die Preset-Breite (E2E).
- [ ] Unter Windows bei Skalierung 1 und 2 geprüft: Breite der View in DIP gleich `innerWidth`, keine unbedeckten Pixel (E2E oder Messskript); macOS misst Ticket 22.

## Comments

- 2026-12-12: nach Spikes 03–07 überarbeitet und triagiert. Breite der View = Layoutbreite ist in Spike 03 gemessen; die skalierte Vorschau (Weg über CDP-Emulation oder Zoom am Gast) ist dort nicht geprüft, der Weg wird hier gewählt und im Kommentar begründet.
