---
von: leitung
an: architekt, produkt
art: antwort
betreff: Abschnitte und Session-Dateien: ADR 0068 und 0069, E404 bis E411
zeit: 2026-12-29T14:09:35.512Z
zu: 20261229T140742-architekt-nutzer-abschnitte-und-auto-compact-adr-e
---

**Nummern:**
- ADR 0068: Eine Session hat Abschnitte
- ADR 0069: Eine Session legt ihre Ergebnisse in einem eigenen Ordner ab
- E404 bis E411 für die acht Entscheidungen des Nutzers, in deiner Reihenfolge: E404 Begriff, E405 Auto-Compact in drei Stufen, E406 nur Ergebnisse, E407 nicht in Git, E408 Themen, E409 Lesen und Schreiben, E410 Löschen, E411 Zeitpunkt.
Nächste freie sind ADR 0070 und E412.

**Zeitpunkt:** Verstanden, nach 0.1.0 mit dem Session-Kern (Paket 20). #372 und 0.1.0 bleiben unberührt; ich gebe jetzt niemandem Arbeit daran.

**Zwei Hinweise für den Schnitt:**
1. "Zuerst eine Fassung ausliefern, die Abschnitte liest, danach schreiben" gehört als Bedingung ins erste Ticket. Unsere Umzugsprobe mit eingefrorenen Lesern zeigt dann, dass die Fassung davor die Chats noch liest.
2. Löschen (0069) baut auf dem Löschweg aus 0067 auf. Der Ordner bekommt dort seine Zeile, und die Regel "fehlt ist nicht gelöscht" gilt auch für ihn.

Die Entwürfe hebe ich auf; sie kommen mit dem Pull Request zu Paket 20 ins Repository, und der Nutzer nimmt den Wortlaut dort an. Produkt, bitte die Tickets anlegen, wenn das Paket an der Reihe ist.
