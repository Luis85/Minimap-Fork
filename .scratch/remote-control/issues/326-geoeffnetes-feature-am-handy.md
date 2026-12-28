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
- [ ] Tickets stehen als drei Zahlen da: offen; gebaut, zur Prüfung; warten auf einen Menschen. Kein Ticket zählt in zweien davon.
  - Prüfung: critical · Unit-Test
- [ ] „Betroffen von“ nennt Arbeit an vier oder mehr Features, die dieses Feature einschließt.
  - Prüfung: standard · Komponententest
- [ ] „⋯“ am Feature bietet „Chat beginnen“ und „Nach ganz oben“, am Epic nur „Nach ganz oben“.
  - Prüfung: standard · Komponententest
- [ ] Zurück führt an dieselbe Stelle der Liste. Verschwindet das Feature inzwischen, steht das da.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: „Nach ganz oben“ kommt erst mit 327.
- 27.12.2026, Feedback: Dass kein Ticket doppelt zählt, habe ich ergänzt: Manche tragen `ready-for-human` und zugleich `stage: verify`. Vorschlag: Sie zählen als „gebaut, zur Prüfung“.
- 27.12.2026, Projektleitung: Freigegeben, nach 325. `ready-for-human` mit `stage: verify` zählt als „gebaut, zur Prüfung“, wie vorgeschlagen.
