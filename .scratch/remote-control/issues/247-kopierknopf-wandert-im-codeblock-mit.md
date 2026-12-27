---
stage: verify
---

# 247: Der Kopierknopf wandert in langen Codeblöcken mit

**What to build:** Beim Rollen durch einen langen Codeblock bleibt sein Kopierknopf im Bild. Am Ende des Blocks bleibt er an dessen Unterkante stehen und rollt mit dem Block hinaus.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-051 · Verwandt: 205 (Code kopieren), 218 (Verlauf bleibt ruhig), 134 (Chat nach dem Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wenn ich einen sehr langen codefence in der antwort eines chats habe soll der copy button mitwandern wenn ich scrolle. Er bleibt am unteren Ende des blocks stehen wenn ich drüber hinaus gescrollt habe“

**Nutzen:** Wer einen langen Block gelesen hat, kopiert ihn sofort, statt zu seinem Anfang zurückzurollen.

## Befund

**Belegt** (nur gelesen, `MessageText.vue`): Der Knopf hat neben dem Code eine eigene, 44 px breite Spalte über die ganze Höhe des Blocks und steht darin oben fest. Platz zum Mitwandern ist also da, ohne Code zu verdecken.

**Vermutet:** Es genügt, den Knopf in dieser Spalte haften zu lassen (`position: sticky`). Dafür darf zwischen Block und rollendem Verlauf kein Element mit eigenem `overflow` liegen; das ist beim Bau zu prüfen.

## Abnahmekriterien

- [x] Ist der Anfang eines langen Blocks aus dem Bild gerollt, steht der Knopf oben im sichtbaren Teil des Blocks, unter dem Kopf des Chats und unter Hinweisen, die darüber liegen.
  - Prüfung: standard · Test im Browser, der die Lage misst
- [x] Am Ende des Blocks bleibt der Knopf innerhalb seiner Unterkante stehen und verlässt mit ihm das Bild. Beim Zurückrollen nimmt er denselben Weg.
  - Prüfung: standard · Test im Browser
- [ ] Der Knopf folgt dem Finger ohne Zittern oder Nachlaufen, und der Verlauf springt nicht.
  - Prüfung: review · am iPhone · Nutzer
- [x] Ein kurzer Block sieht aus wie heute. Bei mehreren Blöcken hintereinander gehört jeder Knopf sichtbar zu seinem Block und kopiert nur diesen.
  - Prüfung: standard · Test im Browser
- [x] Der Knopf verdeckt nie Code, auch nicht beim seitlichen Rollen und bei 320 px, und bleibt mindestens 44 px groß.
  - Prüfung: standard · Test im Browser bei 390 und 320 px
- [x] Nach dem Tippen stehen Haken oder Fehlermeldung am Knopf, wo er gerade ist, und die Stelle im Verlauf bleibt.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahme: Mit „mitwandern“ ist der obere Rand des sichtbaren Teils gemeint, wie der Knopf heute oben im Block steht. Eine Probe am iPhone vor dem Bau halte ich nicht für nötig, weil das Haften kein besonderes Verhalten von iOS ist; das dritte Kriterium prüft es danach.
- 27.12.2026, Projektleitung: angenommen. Bauen, sobald Schritt B grün ist; Schritt C wartet nicht darauf.
- 27.12.2026, Umsetzung: gebaut, reine Gestaltung (`position: sticky`), keine Mitrechnung beim Rollen. Steht oben ein Hinweis, haftet der Knopf darunter (`--covered-top` aus `ScreenOver.vue`). Im Browser gemessen bei 390 und 320 px: mitten im Block 0 px unter dem Chatkopf, mit 60 px hohem Hinweis genau darunter, am Ende 1 px über der Unterkante, zurück gleich; Knopf 44 × 44 px, verdeckt nie Code; kurze Blöcke unverändert 46 px hoch; nach dem Tippen steht die Meldung am Knopf und der Verlauf bleibt. Offen: am iPhone.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 4, 5, 6 belegt. Offen: 3: iPhone.
