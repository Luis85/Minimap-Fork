# 133: Die Liste der Chats nach dem Zielbild

**What to build:** Die Chatliste und die Mindmap benutzen die Bausteine des Design-Systems, und jeder Stand steht als Wort aus einer festen Liste da.

**Type:** task

**Blocked by:** 132

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), C1 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Stand als Wort“ · [Styleguide](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/styleguide.md), „Stand“

**Nutzen:** Man erkennt auf einen Blick, welcher Chat einen braucht, überall mit denselben Wörtern und Farben.

## Hinweise zum Bau

- Die Karte aus #385 ersetzt später die Mindmap (Zielbild, Frage 2). Hier bekommt die Mindmap nur das neue Aussehen, keine neuen Funktionen.
- Fester Platz und Ziehen aus 210 bleiben; im Design-System beginnt das Ziehen mit langem Druck. Weicht 210 davon ab, gilt 210, und die Abweichung steht in den Comments.

## Abnahmekriterien

- [ ] Zeile, Gruppe, Favoriten, Filter, Umbenennen und Sortieren sehen aus wie in `#C1` des Clickdummys.
  - Prüfung: review · Bilder · manual
- [ ] Chats heißen überall „braucht dich“, „läuft“, „bereit“ oder „beendet“. Wörter, Farben und Symbole für Chat, Pull Request, Prüfung, Ticket und Agent stehen in einer Liste, und keine Farbe steht ohne Wort.
  - Prüfung: standard · Unit-Test der Liste, Komponententest
- [ ] Ein leerer Bereich nennt, was dort stehen würde, und den ersten Schritt; fehlt ein Recht, nennt er das Recht und den Weg am Rechner.
  - Prüfung: standard · Komponententest
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 26.12.2026, Projektleitung: Das Statuswort bleibt „frei“, wie in `GLOSSARY.md` und in der App; der Styleguide zieht nach.
