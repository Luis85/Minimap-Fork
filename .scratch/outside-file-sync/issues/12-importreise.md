---
stage: build
---

# 12: Import und Rücknahme durchgängig prüfen

**What to build:** Die erste Ausbaustufe mit isolierten Quellen, Zielen und Profilen als Nutzerreise absichern.

**Type:** task

**Blocked by:** 10, 11

**Status:** ready-for-agent

[Ausbaustufe 1.0](../specs/import-plan.md) · [Spezifikation](../specs/import.md)

## Abnahmekriterien

- [ ] Ein Ordner mit Namenskonflikt, ignorierter und sensibler Datei durchläuft Vorschau, Import und Verlauf. Quelle und Git-Index bleiben unverändert.
- [ ] Nach Neustart schützt die Rücknahme eine lokale Änderung und stellt ein überschriebenes Original wieder her. Ein Abbruch lässt sich fortsetzen.
- [ ] Die Prüfung dokumentiert Plattform, Bedienbarkeit bei großem Baum und offene Plattformfälle. Es werden keine echten Benutzerdaten verwendet.

## Comments

21.12.2026 · Welle 8. Gebaut in f5a99d1d4, b191abfff. Windows x64, isolierte Testordner und Profile. Die Electron-Journey für Ordnerimport, Neustart und Rücknahme bestand einzeln. Die Oberfläche wurde bei 1030 und 1280 Pixeln geprüft. Die Komponentenprüfung umfasst 2.050 Einträge, der Speichertest Abbruch und Fortsetzen nach Neustart. Ausführungsrechte unter macOS und Linux sowie native Dialoge auf diesen Plattformen bleiben separat zu prüfen.

Der erste Lauf von `npm run check` scheiterte bei der Typprüfung. Beide Stellen wurden korrigiert, `npm run typecheck` bestand anschließend.

```text
src/main/outside-file-sync/index.ts(158,5): error TS2322: Type '{ readonly reason: "busy"; value?: never; } | { value: boolean; reason?: never; } | { value: string; }' is not assignable to type 'ImportResult<string>'.
src/renderer/src/frame/ribbon-entries.ts(115,5): error TS2322: Type '{ text: string; tone: "needs-you"; } | undefined' is not assignable to type 'AreaCount | undefined'.
  Property 'spoken' is missing in type '{ text: string; tone: "needs-you"; }' but required in type 'AreaCount'.
```
