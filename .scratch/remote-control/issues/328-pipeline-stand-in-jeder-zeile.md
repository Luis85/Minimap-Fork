---
stage: verify
---

# 328: Backlog: Farbiges Zeichen für den Stand der Prüfungen in jeder Zeile

**What to build:** In der Ansicht „Arbeit“ zeigt jede Zeile mit bekannter Pipeline ein kleines farbiges Zeichen: bestanden, läuft oder fehlgeschlagen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-119 · Verwandt: 279 (Status und Stufe), 315 (Aufbau der Zeile), 316 („Braucht dich“), 317, 325

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „auf der backlog seite arbeit muss ich farbliche status indikatoren an den prs für die pipeline sehen wenn vorhanden“

**Nutzen:** Beim Überfliegen sieht man, welche Arbeit grün ist, welche noch läuft und welche hängt, ohne sie zu öffnen.

## Befund

- Seit 315 nennt die Liste nur fehlgeschlagene Prüfungen, als Text in der dritten Zeile. Bestanden und laufend stehen nirgends. Ist die Arbeit blockiert oder arbeitet jemand daran, fehlt auch der Fehlschlag (`pull-note.ts`).
- Das war so im Backlog-Konzept (K4, „sonstige CI nur im geöffneten Pull Request“). Dieser Wunsch ändert den Punkt.
- Der Stand kommt schon am Handy an (`pull.ci`: `passed`, `failed`, `pending`). Farben und Zeichen gibt es in `checkLooks` (`state-looks.ts`), Wörter in `remote-pulls.ts` unter `ci`. Neue Abfragen bei GitHub braucht es nicht.

## Vorschlag

Das Zeichen steht in der zweiten Zeile bei Nummer, Stufe und Alter, ohne Wort: Haken in Grün, „läuft“ in Blau, Kreuz in Rot, wie im Reiter „Prüfungen“. Die Zeile wird dadurch nicht höher.

## Abnahmekriterien

- [ ] Jede Zeile mit bekanntem Stand zeigt genau ein Zeichen: bestanden grün, läuft blau, fehlgeschlagen rot. Das gilt auch, wenn die Arbeit blockiert ist oder jemand daran arbeitet.
  - Prüfung: standard · Komponententest je Stand · Nutzer
- [x] Gibt es keine Pipeline oder ist ihr Stand unbekannt, steht kein Zeichen und kein leerer Platz da.
  - Prüfung: standard · Komponententest
- [ ] Die Zeichen unterscheiden sich auch in der Form und sind nicht mit Status oder Stufe zu verwechseln. Vorleser hören den Stand als Wort.
  - Prüfung: standard · Komponententest, Bild bei 390 px · Nutzer
- [x] Zeichen, Farben und Wörter sind dieselben wie in der geöffneten Arbeit und kommen aus einer Stelle.
  - Prüfung: review · Durchsicht
- [x] Die Zeile behält ihre Höhe. Bei 320 px ist auch auf Englisch nichts abgeschnitten außer dem Alter; das Zeichen bleibt immer ganz zu sehen.
  - Prüfung: standard · Test im Browser
- [x] Ändert sich der Stand, stimmt das Zeichen nach dem nächsten Abgleich, ohne dass die Zeile springt.
  - Prüfung: standard · Komponententest
- [x] Rot allein heißt nicht „Braucht dich“: Schalter, Zahl und dritte Zeile folgen weiter nur den Regeln aus 316.
  - Prüfung: critical · Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: ein Zeichen ohne Wort in der zweiten Zeile, in jeder Sortierung und jedem Filter offener Arbeit. „Pipeline“ meint alle Prüfungen am neuesten Commit zusammen. Bei „Erledigt“ (321) steht keines.
- 28.12.2026, Feedback: Vorschlag: klein genug für den nächsten Push des Backlogs, vor oder mit 316. Unter „Features“ (325) erscheint es von selbst, weil Arbeit dort gleich aussieht.
- 28.12.2026, Projektleitung: Freigegeben wie vorgeschlagen, als nächster Push der Umsetzung, noch vor 313 Schritt 3 und 316.
- 28.12.2026, Umsetzung: **Gebaut, noch nicht gepusht** (`halt/372-328`). Bilder: `bilder/328-alle.png`, `bilder/328-320-en.png`. Zeichen, Farben und Wörter kommen aus derselben Stelle wie im geöffneten Eintrag. Die Zeile ist so hoch wie vorher, bei 320 px wird nur das Alter gekürzt.
  - Bis 316 gelten für „Braucht dich“ noch die heutigen Regeln: Eine fehlgeschlagene Prüfung, an der niemand arbeitet, steht also weiter dort. Das Zeichen ändert daran nichts.
- 28.12.2026, Umsetzung: Gepusht, zusammen mit `main` über #357. Die CI läuft.
- 28.12.2026, Umsetzung: CI grün auf `aee6e44c87` (Lauf 52193456807, zweiter Versuch; im ersten fiel nur der wacklige Test aus #369), läuft in der App. 1 und 3 warten auf den Blick des Nutzers am iPhone, 7 wird mit 316 abgehakt.
- 28.12.2026, Umsetzung: Mit 316 gilt auch das letzte Kriterium: Schalter, Zahl und dritte Zeile folgen derselben Regel, Rot allein genügt nicht, solange jemand daran arbeitet.
