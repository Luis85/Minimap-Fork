---
stage: verify
---

# 275: Verweise auf Tickets und Pull Requests im Chat sind antippbar

**What to build:** Im Chat am Handy öffnet ein Tipp das Ticket oder den Pull Request, auf den ein Text verweist, direkt in Minimap.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-084 · Verwandt: 143 (Verweise in Berichten), 238 (Ticket, Feature und Epic am Handy lesen), 246 (Inhalte aus Minimap als Referenz), 254 (Berichte am Ende der Nachricht), 276 (Weblinks)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „links und referenzen im chat müssen klickbar sein“

**Nutzen:** Wer in einer Antwort ein Ticket oder einen Pull Request liest, ist mit einem Tipp dort, statt es in einer Liste zu suchen.

## Befund

**Belegt** (nur gelesen):

- Links sind im Chat absichtlich abgeschaltet: `inertHtml` (`native-block-view.ts`) nimmt jedem Verweis sein Ziel, `MessageText.vue` nutzt es. Er sieht weiter wie ein Link aus, tut aber nichts.
- In Berichten geht es schon: `linkParts` erkennt `#372`, `remote-control/143` und Pfade unter `.scratch/`. Der Rechner prüft, ob es das Ziel gibt, und nur dann ist der Text antippbar (`pages.ts`, `PageText.vue`).
- Ansichten für Ticket, Feature, Epic, Pull Request und Bericht gibt es am Handy. Eine Ansicht für beliebige Dateien fehlt.
- Eigene Nachrichten stehen als reiner Text da.

## Vorschlag

| Im Text | Ein Tipp öffnet |
| --- | --- |
| `#372` oder die GitHub-Adresse eines Pull Requests des Projekts | den Pull Request in Minimap |
| `remote-control/143`, Pfad unter `.scratch/` | das Ticket |
| „Ticket 143“ ohne Bereich | das Ticket, wenn der Bereich durch das verknüpfte Feature des Chats eindeutig ist |
| anderer Pfad, Commit, Branch, bis 276 auch Weblinks | nichts, bleibt Text ohne Aussehen eines Links |

## Abnahmekriterien

- [x] Die Verweise der Tabelle sind in Antworten und eigenen Nachrichten antippbar, auch in Listen, Tabellen und als kurzer Code in einer Zeile. In Codeblöcken bleibt alles Text.
  - Prüfung: standard · Komponententest je Form
- [x] Antippbar ist nur, was der Rechner im Projekt gefunden hat. Gleiche Regel wie in Berichten, eine gemeinsame Stelle im Code.
  - Prüfung: critical · Test am Hauptprozess: unbekannte Nummer, fremdes Projekt, fehlendes Recht
- [x] „Zurück“ führt an dieselbe Stelle im Chat.
  - Prüfung: standard · Komponententest
- [ ] Was nicht antippbar ist, sieht nicht wie ein Link aus. Was es ist, hat eine fingerbreite Fläche und ist für Vorleser ein Link.
  - Prüfung: standard · Komponententest
- [ ] Während eine Antwort wächst, springt der Text nicht, wenn Verweise antippbar werden.
  - Prüfung: standard · E2E

## Comments

- 27.12.2026, Feedback: Annahmen: Gemeint ist der Chat am Handy. Beliebige Dateien sind nicht dabei, weil es dafür noch keine Ansicht gibt; das wäre ein eigenes Ticket.
- 27.12.2026, Feedback: Weblinks samt Probe am iPhone stehen auf Bitte der Projektleitung in 276.
- 27.12.2026, Projektleitung: Freigegeben, nach 269.
- 27.12.2026, Umsetzung: Gebaut (`halt/372-275`, noch nicht gepusht): Tickets und Pull Requests sind in Antworten und eigenen Nachrichten antippbar, auch in Listen, Tabellen und kurzem Code; Codeblöcke bleiben Text. Berichte und Chats nutzen dieselbe Prüfung am Rechner. „Zurück“ führt auf genau den angetippten Verweis. Am Handy öffnet sich nur ein Ticket, das der Chat nennt. **Grenze:** gilt für Chats, die Minimap führt, nicht für Terminal-Sessions. Bild: `../bilder/275-verweise-390.png` (kommt mit dem Push).
- 28.12.2026, Umsetzung: Im Browser nachgemessen (390 und 320 px, mit Liste und kurzem Code). **Zu 5:** Alle Zeilen liegen vor und nach dem Verlinken gleich, nichts springt; gemessen ist das örtlich, einen E2E-Fall gibt es dafür nicht. **Zu 4:** Die Tippfläche ist 77 px breit und 40 px hoch, bei kurzem Code 35 px. Mehr Höhe überdeckte bei 24 px Zeilenabstand den Verweis in der Nachbarzeile, darum bleibt es so. Ob das am iPhone reicht, sagt der Nutzer.
- 28.12.2026, Umsetzung: Läuft in der App (`8bb8e89e3e`), Lauf 52231467851 ist grün. Belegt sind 1 bis 3 (`linked-html.test.ts`, `chat-references.test.ts`, `References.test.ts`). Offen: Die Fingerbreite (4) und das ruhige Wachsen (5) prüft noch kein Test, beides messe ich im Browser nach. Im ersten Lauf war ein E2E-Fall rot, weil er Verweise im Bericht noch als Knopf suchte; der Fall ist angepasst.
