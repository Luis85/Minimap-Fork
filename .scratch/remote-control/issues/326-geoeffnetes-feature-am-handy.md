---
stage: verify
---

# 326: Geöffnetes Feature am Handy

**What to build:** Ein Tipp auf ein Feature öffnet es und zeigt zuerst, was den Nutzer braucht.

**Type:** task

**Blocked by:** 325

**Status:** ready-for-agent

Meldung: FB-118 · Verwandt: 320 (geöffnete Arbeit), 325, workflow-board/97

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Ansicht „Features“ (`prototype/backlog-konzept/features.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Stand, Arbeit und Chats eines Features stehen an einem Ort.

## Befund

- Punkt P5. Laut Konzept warten viele Tickets auf einen Menschen, teils obwohl sie schon gebaut sind; deshalb zählen sie hier und nicht unter „Braucht dich“.

## Abnahmekriterien

- [ ] Folge: Chat, der auf eine Antwort wartet, was den Nutzer braucht, weitere Arbeit, Chats, Tickets, „Betroffen von“, Beschreibung. Leeres fehlt.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Tickets stehen als drei Zahlen da: offen; gebaut, zur Prüfung; warten auf einen Menschen. Kein Ticket zählt in zweien davon.
  - Prüfung: critical · Unit-Test
- [x] „Betroffen von“ nennt Arbeit an vier oder mehr Features, die dieses Feature einschließt.
  - Prüfung: standard · Komponententest
- [x] „⋯“ am Feature bietet „Chat beginnen“ und „Nach ganz oben“, am Epic nur „Nach ganz oben“.
  - Prüfung: standard · Komponententest
- [x] Zurück führt an dieselbe Stelle der Liste. Verschwindet das Feature inzwischen, steht das da.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: „Nach ganz oben“ kommt erst mit 327.
- 27.12.2026, Feedback: Dass kein Ticket doppelt zählt, habe ich ergänzt: Manche tragen `ready-for-human` und zugleich `stage: verify`. Vorschlag: Sie zählen als „gebaut, zur Prüfung“.
- 27.12.2026, Projektleitung: Freigegeben, nach 325. `ready-for-human` mit `stage: verify` zählt als „gebaut, zur Prüfung“, wie vorgeschlagen.
- 28.12.2026, Umsetzung: Gebaut, noch nicht gepusht; Kriterien hake ich nach grüner CI ab. Bild: `bilder/326-feature.png` (Liste, geöffnet bei 390 px, Englisch bei 320 px).
  - **Zählung:** Jedes offene Ticket zählt genau einmal, geschlossene nicht. `needs-info` wartet immer auf einen Menschen, `ready-for-human` nur, solange `stage` keine Prüfspalte nennt. Die Zahl „offen“ in der Liste ist jetzt dieselbe: Tickets, die auf einen Menschen warten, zählen dort nicht mehr mit.
  - **Chats:** höchstens fünf, wartende zuerst, dann arbeitende. Neu zählt auch ein Chat, an dessen erster Nachricht das Feature hing, denn so beginnt „Chat beginnen“.
  - **Tippen:** Der Name öffnet das Feature, der Pfeil klappt es auf. Vorher klappte beides auf.
  - **Grenzen:** Die Beschreibung ist die kurze aus der `spec.md`, höchstens 600 Zeichen. Die Zahlen sind bis zu 60 s alt.
  - **Nachtrag:** „Nach ganz oben“ steht seit 327 am Feature (Liste und geöffnet) und am Epic.
- 28.12.2026, Umsetzung: Grün auf `afec830b89` (Lauf 52278766916) und in der App. Offen: „Nach ganz oben“ kommt mit 327, dazu der Blick des Nutzers am iPhone.
- 28.12.2026, Umsetzung: „Nach ganz oben“ läuft mit `42636e9eb4` (Lauf 52282833292). Kriterium 1 bleibt bis zum Blick des Nutzers am iPhone offen.
