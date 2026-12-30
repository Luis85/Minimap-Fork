# 261: „Mehr zum Chat“ neu gestalten

**What to build:** Das Blatt „Mehr zum Chat“ bekommt eine neue Gestaltung. Der Nutzer wählt sie aus Entwürfen, die er am iPhone öffnet; erst danach wird gebaut.

**Type:** task

**Blocked by:** 255, 257, 260

**Status:** ready-for-agent

Meldung: FB-063 · Verwandt: 221, 242 (Inhalt des Blatts), 230 (Lage), 134 (Zielbild), 231, 235 (Auswahl aus Entwürfen), 259 (Hervorhebung nur mit Bedeutung)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026 über das Blatt: „Das Design gefällt mir auch überhaupt nicht“

**Nutzen:** Kontext und Kontingent sind auf einen Blick erfasst. Der Rest ist geordnet, statt als lange Liste von Zeilen zu wirken.

## Befund

**Belegt** (nur gelesen, `ChatFacts.vue`): Alle Abschnitte sehen gleich aus, kleine graue Überschrift, Zeilen mit Wert rechts, Trennlinie. Wichtiges und Nebensächliches unterscheiden sich nicht. Seit 221 sind Arbeitsstand, Verknüpfungen und Aktivität dazugekommen; jeder Abschnitt macht das Blatt länger.

**Vermutet:** Es stört vor allem die lange, gleichförmige Liste. Der Nutzer hat nicht gesagt, was ihm genau missfällt. Gemeint ist das ganze Blatt, das hat er bestätigt.

## Vorschlag

Drei Entwürfe mit denselben echten Angaben, hell und dunkel:

- **a:** Oben Kontext und Kontingent groß, darunter Kacheln für Verbrauch, Aktivität und Erstelltes, die sich bei Bedarf öffnen.
- **b:** Gruppierte Listen wie in den Einstellungen von iOS, mit Untermenüs; das Blatt passt ohne Rollen auf den Bildschirm.
- **c:** Reiter „Stand“, „Verlauf“ und „Umgebung“, je ohne langes Rollen.

## Abnahmekriterien

- [x] Vor dem Bau liegen drei Entwürfe als Seite vor, die der Nutzer am iPhone öffnet, mit einem kurzen und einem sehr vollen Chat. Er wählt einen, die Wahl steht hier.
  - Prüfung: review · am iPhone · Nutzer
- [x] Kontext und Kontingent stehen beim Öffnen ohne Rollen da, auch bei einem vollen Chat.
  - Prüfung: standard · Test im Browser bei 390 × 844 und 320 px
- [x] Keine heutige Angabe geht verloren; was nicht sofort zu sehen ist, ist mit einem Tipp erreichbar.
  - Prüfung: standard · Komponententest
- [ ] Beim Nachladen von Angaben springt das Blatt nicht, und es öffnet nicht langsamer als heute.
  - Prüfung: standard · Test im Browser, der Lage und Zeit misst
- [ ] Gut lesbar in Hell und Dunkel (Kontrast mindestens 4,5:1), bei großer Schrift und mit Vorleser.
  - Prüfung: review · Bilder, Kontrastmessung
- [ ] Die gebaute Fassung gefällt dem Nutzer am iPhone.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Vom Nutzer bestätigt: „für das design meinte ich das ganze modal“.
- 27.12.2026, Projektleitung: angenommen. Die drei Entwürfe macht die Projektleitung selbst, sobald die App Schritt B hat, damit die Umsetzung am Server bleibt. Gebaut wird erst nach der Wahl des Nutzers und nach 255, 257 und 260. Der Inhalt der Entwürfe schließt „Erstellt“ (255) und die vollständigen Token (257) schon ein; die Knöpfe fehlen darin (260).
- 27.12.2026, Projektleitung: Die drei Entwürfe liegen dem Nutzer als Seite vor, Quelle: `prototype/blatt/index.html`, mit vollem und kurzem Chat, hell und dunkel. Empfehlung: b. Die Wahl steht noch aus.
- 27.12.2026, Projektleitung: **Entschieden.** Der Nutzer hat die Entwürfe am iPhone geöffnet und **c** gewählt: Reiter „Stand“, „Verlauf“ und „Umgebung“. Aufteilung wie im Entwurf:
  - **Stand:** Kontext und Kontingente, Arbeitsstand, Verknüpft mit
  - **Verlauf:** Erstellt, Aktivität, Verbrauch
  - **Umgebung:** Womit und wo
  - Das Blatt öffnet immer mit „Stand“. Abschnitte ohne Inhalt fehlen; ein Reiter ohne jeden Inhalt steht nicht da. Beim Wechsel des Reiters bleibt die Höhe des Blatts ruhig. 254, 255, 257 und 260 bauen ihre Angaben gleich so, dass sie in diese Reiter passen; ist es weniger Arbeit, 261 mit ihnen zusammen zu bauen, dann so.
- 27.12.2026, Umsetzung: **Entwurf c gebaut**, die CI steht aus.
  - Kontext und Kontingente stehen bei 390 × 844 und 320 × 568 ohne Rollen da, auch bei einem vollen Chat. Die Höhe des Blatts bleibt beim Wechsel der Reiter gleich und ändert sich nicht, wenn Angaben nachkommen.
  - Kleinster Kontrast 7,46:1. Die Handyseite gibt es nur dunkel, darum ist Hell nicht geprüft.
  - Der Reiter „Verlauf“ rollt bei vielen Seiten und voller Aktivität weiterhin.
  - Bei fremden Sessions steht unter „Umgebung“ nur, was der Rechner weiß.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3 belegt. Offen: 4: Zeit beim Öffnen nicht gemessen. 5: große Schrift und Vorleser. 6: Nutzer.
