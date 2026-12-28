---
stage: verify
---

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
- [x] Chats heißen überall „braucht dich“, „läuft“, „bereit“ oder „beendet“. Wörter, Farben und Symbole für Chat, Pull Request, Prüfung, Ticket und Agent stehen in einer Liste, und keine Farbe steht ohne Wort.
  - Prüfung: standard · Unit-Test der Liste, Komponententest
- [x] Ein leerer Bereich nennt, was dort stehen würde, und den ersten Schritt; fehlt ein Recht, nennt er das Recht und den Weg am Rechner.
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
- 27.12.2026, Umsetzung: **Gebaut**, örtlich auf `halt/133`, noch nicht gepusht; Kriterien nach grüner CI. In Chromium angesehen bei 390 px und 320 px, Deutsch und Englisch: alle Ziele mindestens 44 px, nur die Filterleiste rollt seitlich. Der Kontrast ist nicht nachgemessen.
  - Favorit, „Nach oben“, „Nach unten“ und die eigene Gruppe stehen jetzt in einem Menü je Zeile statt als Stern und Auswahlfeld. Ein Favorit zeigt dort den Stern.
  - Zeichen und Farbe jedes Stands stehen in `state-looks.ts`, das Wort kommt aus dem Katalog. Tickets fehlen dort: Ihre Stände sind die Spalten des Projekts und haben keine Farbe.
  - Abweichung: Unter dem Titel stehen bis zu fünf Angaben statt drei (Stand, Alter, Pull Request, Projekt, Ort oder Worktree). Was die Überschrift oder die Ansicht schon nennt, fällt weg.
  - Geänderte Erwartungen in den Tests: Der Kopf nennt das Projekt, darunter „Chats“. Ohne Chats steht dort, was hier stünde, und bei fehlendem Recht dessen Name. In der Zeile kommt das Alter vor Projekt und Ort, die offene Frage zuletzt. Die Knöpfe für Favorit und Gruppe sind Einträge im Menü. Selektoren greifen über `data-slot`; auch die noch nicht umgestellten Zeilen von Backlog, Inbox und Agenten tragen diese Namen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3 belegt. Offen: 2: Die Stände der Tickets fehlen in der gemeinsamen Liste der Zeichen, sie hat auch keinen eigenen Test. 5: Kontrast nicht gemessen. 4: E2E und Handprobe. 1, 6: Bilder, Durchsicht.
- 28.12.2026, Umsetzung: Test für die gemeinsame Liste der Stände ergänzt (`state-looks.node.test.ts`): Zu jedem Zeichen gehört in beiden Sprachen ein eigenes Wort (2). **An die Projektleitung:** Stände von Tickets stehen weiter nur als Wort da, weil es die Spalten des Projekts sind. Die Zeichen des Pull Requests stehen seit 279 in `PullStatus.vue`. Genügt das für 2? Kriterien nach grüner CI.
- 28.12.2026, Projektleitung: Genügt für Kriterium 2. Stände von Tickets sind frei benannte Spalten des Projekts; sie stehen als Wort ohne Farbe und Zeichen da.
- 28.12.2026, Umsetzung: Kriterium 2 abgehakt nach der Antwort der Projektleitung, belegt durch `state-looks.node.test.ts` (grün auf `5e255caf2c`).
