# 232: Die untere Navigation wirkt luftiger

**What to build:** Die untere Navigation steht frei auf dem Grund der Seite, ohne Linie und Kasten, mit mehr Abstand; der gewählte Reiter liegt in einer ruhigen Kapsel.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-036 · Verwandt: 132 (Navigation mit Nuxt UI), 222 (Reihenfolge), 219 (unterer Rand), 231 (Eingabefeld)

Plan: ändert das Zielbild (#386), Styleguide „Symbole“, falls die Wörter entfallen

## Anlass

Der Nutzer am 26.12.2026 zu denselben Bildern wie in 231: „Mir gefällt auch die Navigationsbar unten sehr gut, das wirkt luftiger als bei uns“.

**Nutzen:** Der untere Rand wirkt leichter, der Blick bleibt beim Gespräch.

## Befund

**Vorbild,** gemessen auf 390 Punkte Breite: vier Zeichen ohne Wörter, etwa 78 Punkte auseinander, kein Rahmen und keine Trennlinie. Der gewählte Reiter liegt in einer grauen Kapsel von etwa 66 × 43 Punkten. Beim Schreiben fehlt die Navigation, wie bei Minimap.

**Belegt** (nur gelesen, `TabBar.vue` aus 132): fünf Reiter mit Zeichen und Wort in 12 px, über der Leiste eine Linie, der gewählte Reiter blau hinterlegt mit fetter Schrift.

**Zu bedenken:** Fünf Zeichen ohne Wörter sind schwerer zu erkennen, vor allem Backlog (Pull-Request-Zeichen) und Inbox. Der angenommene Styleguide verlangt dort ein Wort. Ob die Wörter bleiben, entscheidet der Nutzer; die Frage läuft.

## Abnahmekriterien

- [x] Vor dem Bau sieht der Nutzer am Handy einen Entwurf mit Wörtern und einen ohne und wählt.
  - Prüfung: review · Clickdummy · Nutzer
- [ ] Zwischen Inhalt und Navigation steht keine Linie und kein Kasten. Der gewählte Reiter ist an Kapsel und Zeichen zu erkennen, auch ohne Farbe.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [x] Jeder Reiter hat einen Namen für Vorleser, auch wenn kein Wort dasteht, und ein Ziel von mindestens 44 px.
  - Prüfung: critical · Komponententest
- [ ] Die Zahl, wie viele dich brauchen, bleibt am Reiter lesbar und verdeckt kein Zeichen.
  - Prüfung: standard · Komponententest und Bilder
- [ ] Die Navigation nimmt nicht mehr Höhe ein als heute und liegt nicht im Balken von iOS.
  - Prüfung: standard · Test im Browser, dazu am iPhone · manual
- [ ] Der Styleguide im Zielbild nennt die gewählte Fassung.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Feedback: Annahmen: Reiter und Reihenfolge aus 222 bleiben. Gemeint ist die Wirkung, nicht die Zeichen der anderen App.
- 26.12.2026, Projektleitung: Angenommen. Zuerst ein gemeinsamer Clickdummy mit 231, mit und ohne Wörter unter den Zeichen. Gebaut wird nach der Wahl des Nutzers.
- 26.12.2026, Umsetzung: Der gemeinsame [Clickdummy](../prototype/luftig/README.md) liegt bereit, am Handy unter https://claude.ai/artifact/Q7hEiPRSbc1MrPCDZuTBfC (nur mit dem Claude-Konto des Nutzers zu öffnen). Gemessen in Chromium bei 390 und 320 px: Ziele mindestens 44 px, keines überlappt, die Navigation ist mit 56 px so hoch wie heute (57).
- 26.12.2026, Projektleitung: Der Nutzer hat am Clickdummy 1 gewählt (Reiter mit Wörtern). Bauen nach 133.
- 27.12.2026, Projektleitung: **Entschieden, anders als am 26.12.2026.** Der Nutzer hat den Clickdummy am iPhone in Remote Control geöffnet und gewählt: Leiste **n2**, nur Zeichen, keine Wörter. Der gewählte Reiter liegt in der Kapsel. Umso wichtiger sind die Kriterien zum Namen für Vorleser und zum Erkennen ohne Farbe. Bauen nach 133.
- 27.12.2026, Umsetzung: **Gebaut** als n2, örtlich auf `halt/232`, noch nicht gepusht; Kriterien nach grüner CI. In Chromium gemessen: 56 px hoch (vorher 57), quer 44 px; Ziele 75 × 48 px bei 390 und 61 × 48 px bei 320. Den gewählten Reiter zeigen Kapsel, hellere Farbe und kräftigerer Strich; wer mit eigenen Farben liest, sieht statt der Kapsel einen Rand. Der Name steht für Vorleser da, mit der Maus beim Zeigen. Offen: der Balken von iOS am iPhone und der Styleguide in #386, der noch Wörter verlangt.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 3 belegt. Offen: 6: Der Styleguide verlangt noch Wörter. 2, 4, 5: Bilder und iPhone.
