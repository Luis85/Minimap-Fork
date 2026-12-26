# 136: Inbox, Agenten und Einstellungen nach dem Zielbild

**What to build:** Die Einstellungen trennen „Projekt“ von „Dieses Gerät“; Inbox und Agenten benutzen dieselben Bausteine wie der Rest.

**Type:** task

**Blocked by:** 132

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), I1, I2, E1 bis E3 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Formular“

**Nutzen:** Man weiß, ob eine Einstellung für das Projekt oder nur für dieses Handy gilt.

## Hinweise zum Bau

- Watcher (#383), Teilen über Git (#388) und Feedback (#390) kommen mit ihren Pull Requests. Hier entsteht kein leerer Platz dafür.

## Abnahmekriterien

- [ ] Inbox, Unterhaltung, Agenten und Einstellungen sehen aus wie in `#I1`, `#I2`, `#E1`, `#E2` und `#E3`.
  - Prüfung: review · Bilder · manual
- [ ] Unter „Projekt“ stehen die Agenten, unter „Dieses Gerät“ Vorgaben für neue Chats, Benachrichtigen, Verbindung, Rechte, Fassung samt Update-Hinweisen (122), Installieren und Abmelden.
  - Prüfung: standard · Komponententest · manual
- [ ] Beschriftungen stehen immer über dem Feld; Fehler erscheinen erst nach dem Versuch und am Feld.
  - Prüfung: standard · Komponententest
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
