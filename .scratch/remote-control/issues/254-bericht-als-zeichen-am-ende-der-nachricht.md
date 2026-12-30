# 254: Ein Bericht ist auch am Ende der Nachricht erreichbar

**What to build:** Legt ein Agent einen Bericht oder eine andere Seite an, steht am Ende seiner Nachricht ein kleines, zurückhaltendes Dateizeichen, das sie öffnet. Die große Karte am Anfang bleibt, wie sie ist.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-057 · Verwandt: 143 (Berichte in Remote Control), 206, 220 (Knöpfe unter der Antwort), 218 (Verlauf bleibt ruhig), 134 (Chat nach dem Zielbild), 255 (erstellte Seiten in „Mehr zum Chat“)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wenn ein Agent mit dem tooling einen Report oder ähnliches erstellt, erscheint der button zum öffnen am Anfang der Nachricht. Es sollte aber am Ende der Nachricht als file icon klein und dezent erreichbar sein.“

**Nutzen:** Wer eine Antwort zu Ende gelesen hat, findet den Bericht dort, wo der Blick gerade ist, und muss nicht zum Anfang zurückrollen.

**Berichtigt vom Nutzer am 27.12.2026:** „Ich finde den aktuellen großen item button am anfang des chats gut, ich brauche nur auch die besprochenen zugänge am ende um es dem nutzer leichter zumachen“

## Befund

**Belegt** (nur gelesen):

- Die Karte steht nach der Zeile des Verlaufs, die vor dem Anlegen der Seite begann (`chat-pages.ts`, `ChatHistory.vue`). Der Agent legt sie meist an, bevor er seine Antwort schreibt; darum steht sie darüber.
- Unter einer fertigen Antwort gibt es schon eine Reihe mit Kopieren, Abzweigen, Daumen und Fragezeichen (`ChatMessage.vue`). Dort passt das Zeichen hin.
- Wird eine Seite später aktualisiert, bleibt die Karte an der Stelle des ersten Anlegens.

## Abnahmekriterien

- [ ] Hat der Agent in einem Lauf eine Seite angelegt, steht in der Reihe unter seiner abschließenden Antwort ein Dateizeichen in der Größe und Farbe der übrigen Zeichen. Die Karte am Anfang bleibt in Lage und Aussehen unverändert.
  - Prüfung: review · Komponententest, Bilder bei 390 und 320 px · Nutzer
- [ ] Ein Tipp öffnet die Seite, „Zurück“ führt an dieselbe Stelle im Verlauf. Die Fläche zum Tippen ist mindestens 44 px groß, und Vorleser nennen Art und Titel.
  - Prüfung: standard · Komponententest
- [x] Bei mehreren Seiten steht ein Zeichen mit Anzahl; ein Tipp zeigt sie mit Titel zur Auswahl.
  - Prüfung: standard · Komponententest
- [x] Hat der Agent eine Seite in einem späteren Lauf aktualisiert, steht das Zeichen auch dort. Beide öffnen den neuesten Stand.
  - Prüfung: standard · Unit-Test
- [x] Endet der Lauf ohne abschließende Antwort, etwa durch Unterbrechen, bleibt die Seite am Ende dieses Laufs erreichbar.
  - Prüfung: standard · Unit-Test
- [x] Erscheint das Zeichen, springt der Verlauf nicht, auch nicht am unteren Rand. Bei 320 px passt die Reihe, ohne dass sich Flächen überdecken.
  - Prüfung: standard · Test im Browser, der die Lage misst
- [x] Eine Seite, die eine Antwort des Nutzers braucht oder sich nur am Rechner öffnen lässt, sagt das weiterhin im Verlauf.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: „Oder ähnliches“ meint alle Seiten, die ein Agent über Minimap anlegt, auch eigene (144). Solange der Lauf noch arbeitet, erscheint das Zeichen erst mit der fertigen Antwort. Offene Fragen an den Nutzer bleiben auffällig, sie dürfen nicht hinter einem kleinen Zeichen verschwinden.
- 27.12.2026, Projektleitung: angenommen, die Annahmen gelten. Mit 255 zusammen bauen und pushen, nach 251 und vor 249.
- 27.12.2026, Feedback: Nach der Freigabe geändert: Meine Annahme, die Karte entfalle, war falsch. Das Zeichen kommt zusätzlich, die Karte bleibt.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - Das Zeichen steht unter der abschließenden Antwort jedes Auftrags, in dem eine Seite entstand oder sich änderte. Endete der Auftrag ohne Antwort, steht es dort am Ende.
  - Es steht nur für Seiten, die sich am Handy öffnen lassen. Offene Fragen und Seiten nur für den Rechner sagt weiter die Karte.
  - **Im Browser gemessen** (390 und 320 px): Der Verlauf springt nicht, wenn das Zeichen erscheint, weder am Ende noch weiter oben. Mit Abzweigen-Knopf ragte die Reihe zuerst über den Rand, bei 320 px um 75 px. Wo es eng ist, stehen „Antwort kopieren“ und „Abzweigen“ jetzt nur als Zeichen da; Vorleser hören die Wörter weiter.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3, 4, 5, 6, 7 belegt. Offen: 2: Höhe von 44 px nicht belegt. 1: Nutzer.
