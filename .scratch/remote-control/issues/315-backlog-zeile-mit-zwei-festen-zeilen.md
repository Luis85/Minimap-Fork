---
stage: verify
---

# 315: Backlog: Jede Zeile hat zwei feste Zeilen, eine dritte nur bei Besonderem

**What to build:** Ein Pull Request zeigt in der Liste Symbol und einzeiligen Titel, darunter Nummer, Stufe und letzte Aktivität. Eine dritte Zeile nennt höchstens eine Besonderheit.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 279 und 280 (gleicher Umbau), 316, 317, 319

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Die Liste ist ruhig und gleichmäßig; auffällig ist nur, was auffallen soll.

## Befund

- Konzept K4, Entscheidung E6. Ersetzt den Teil von 279, nach dem CI und Blocker in jeder Zeile stehen.
- Heute stehen Nummer, Alter, Tickets, Stufe, Status, CI und Blocker als grauer Text hintereinander (`PullRow.vue`).

## Abnahmekriterien

- [x] Immer da: Symbol des Status, Titel in genau einer Zeile und sonst gekürzt, darunter Nummer, Stufe als Badge und letzte Aktivität.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Die dritte Zeile zeigt höchstens eine Angabe, in dieser Folge: braucht dich mit Grund, blockiert durch, Autopilot oder Session arbeitet, wartet auf Autopilot. Trifft nichts zu, fehlt sie.
  - Prüfung: critical · Komponententest je Fall und Vorrang
- [x] Ticketzahl, sonstige CI, Git-Basis und Wortlaut der Frage stehen nur im geöffneten Pull Request, nicht in der Liste.
  - Prüfung: standard · Komponententest
- [x] In einer gefilterten Liste ohne Baum nennt ein Kind klein seinen übergeordneten Pull Request.
  - Prüfung: standard · Komponententest, sobald es den Baum gibt (317)
- [x] Vorleser hören den vollen Titel, Status, Stufe und die Besonderheit.
  - Prüfung: standard · Komponententest · manual
- [ ] Bei 320 und 390 px ist nichts überlappt, auch auf Englisch.
  - Prüfung: standard · Test im Browser

## Comments

- 27.12.2026, Feedback: Bitte mit 279 und 280 in einem Push, damit die Zeile nur einmal umgebaut wird. Bis 316 gelten für „Braucht dich“ die heutigen Regeln.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2. Zusammen mit 279 und 280.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Umsetzung: **Gebaut mit 279, 280 und 315, noch nicht gepusht** (`halt/372-279`), kommt nach 312.
  - „Chat arbeitet“ kommt aus der Liste der Sessions am Handy. Ein Chat, der auf dich wartet, zählt hier noch nicht, das regelt 316.
  - **Ergänzt:** Eine beschädigte Akte steht nach allen vier Fällen als letzter in der dritten Zeile, in Rot wie bisher. Sonst wäre sie in der Liste nicht mehr zu sehen.
  - Der Pfeil am Ende der Zeile fehlt wie im Clickdummy; sein Platz gehört später dem Menü (320).
  - Offen bis 317: der übergeordnete Pull Request in gefilterten Listen.
- 27.12.2026, Feedback: Die Zeile bleibt, wie sie ist. Neu sind nur Wörter in der dritten Zeile, etwa „Prüfung fehlgeschlagen“ (323).
- 28.12.2026, Umsetzung: Gepusht mit `aeea5bf88c`, `Entwurf grün` im Lauf 52185262537, die App läuft darauf. Offen: der übergeordnete Eintrag in gefilterten Listen (kommt mit 317) und ein englisches Bild bei 320 px.
- 28.12.2026, Feedback: Der Nutzer möchte den Stand der Prüfungen als farbiges Zeichen in jeder Zeile sehen (FB-119). Das ergänzt 328; der übrige Aufbau der Zeile bleibt.
- 28.12.2026, Umsetzung: Kriterium 4 ist mit dem Baum aus 317 belegt (`8d0fcb8532`).
