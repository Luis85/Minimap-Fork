# 295: Beim Wischen folgen die Ansichten dem Finger, wie in iOS

**What to build:** Wischt man zurück, schiebt sich die offene Ansicht mit dem Finger nach rechts hinaus, und darunter erscheint die vorige. Beim Loslassen gleitet sie zu Ende oder zurück.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-103 · Verwandt: 201 und 225 (Wischgesten), 219 (eine Bewegung), 224 und 281 (Ziehen), 259

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „die übergänge der views beim wischen sollte smoother gehen, mehr ios style“

**Nutzen:** Man sieht, wohin man kommt, bevor man loslässt, und die App fühlt sich an wie eine installierte.

## Befund

- Heute bewegt sich beim Wischen nur ein runder Pfeil vom Rand ins Bild (`SwipeHint.vue`). Die Ansicht selbst steht still und ist nach dem Loslassen ohne Übergang ausgetauscht.
- `PhoneApp.vue` baut immer nur eine geöffnete Ansicht auf. Die vorige gibt es während des Wischens nicht; sie entsteht erst beim Wechsel, und ein Chat liest dann seinen Verlauf. Die Liste ist ein eigener Bereich des Rahmens.
- Leseposition und angefangener Text der vorigen Ansicht sind gemerkt (201). Erkennung, Schwellen und Abbruch der Geste sind fertig und bleiben (`use-edge-swipe.ts`).

**Folgerung:** Die Bewegung ist der kleine Teil. Der große ist, die vorige Ansicht schon beim Ziehen zeigen zu können, ohne dass sie mitarbeitet.

## Vorschlag

Wie die Navigation in iOS: Die obere Ansicht folgt dem Finger eins zu eins, mit leichtem Schatten an der Kante. Die untere kommt etwa ein Drittel versetzt und leicht abgedunkelt nach. Loslassen führt mit der Geschwindigkeit des Fingers weiter. Der Pfeil entfällt.

## Abnahmekriterien

- [ ] **Zuerst eine Probe am iPhone** vom Homescreen: zwei echte Ansichten, darunter ein langer Chat, die dem Finger folgen. Der Nutzer stimmt Weg, Dauer und Schwelle zu, bevor gebaut wird.
  - Prüfung: review · am iPhone · Nutzer
- [ ] Beim Wischen zurück und vor folgt die Ansicht dem Finger in jedem Bild, und die andere ist dabei schon mit ihrem letzten Stand und an ihrer Leseposition zu sehen, nie leer.
  - Prüfung: standard · Test im Browser, dazu am iPhone · Nutzer
- [ ] Loslassen führt ohne Halt oder Sprung zum Ziel oder zurück. Ein neuer Finger während der Bewegung oder ein schneller zweiter Wisch lässt nichts halb stehen.
  - Prüfung: critical · Komponententest, dazu am iPhone
- [ ] Nach der Bewegung rückt nichts nach: gleiche Leseposition, Kopf und Eingabefeld an ihrer Stelle.
  - Prüfung: standard · Test im Browser, der die Lage misst · Nutzer
- [ ] Die Ansicht darunter ist nur ein Bild, solange der Wisch nicht gilt: Sie sendet nichts, gilt nicht als gelesen oder geöffnet, nimmt keinen Tipp an und wird nicht vorgelesen. Ein abgebrochener Wisch hinterlässt keine Spur.
  - Prüfung: critical · Komponententest
- [ ] Die Bewegung läuft am iPhone des Nutzers flüssig, auch aus einem Chat mit 500 Nachrichten. Gemessen ist die Zeit je Bild; sie steht in den Comments.
  - Prüfung: critical · Messung, dazu am iPhone · Nutzer
- [ ] Auch der Knopf „Zurück“ und das Öffnen einer Zeile gleiten kurz in derselben Art. Der Wechsel zwischen den Reitern unten bleibt ohne Bewegung, wie in iOS; Kopf und Leiste springen dabei nicht.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Mit „Bewegung reduzieren“ wechselt die Ansicht wie heute ohne Gleiten.
  - Prüfung: standard · Komponententest
- [ ] Wann ein Wisch gilt und was ihn verhindert, bleibt wie in 201 und 225: Rollen, Codeblöcke, Mindmap, Markieren und Ziehen. In Safari und auf Android bleibt die Geste des Browsers.
  - Prüfung: critical · vorhandene Tests
- [ ] Eine offene Tastatur schließt sich beim Wischen, ohne dass die Seite springt (219).
  - Prüfung: standard · am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahmen: Dass auch „Zurück“ und Öffnen gleiten, hat der Nutzer nicht gesagt; sonst wirkte derselbe Weg je nach Bedienung verschieden. In der breiten Ansicht mit Liste und Chat nebeneinander ändert sich nichts.
- 27.12.2026, Feedback: Vorschlag: die Probe auf die gemeinsame Seite mit 276, 281 und 292. Aufwand liegt vor allem in der zweiten Ansicht und ihrer Geschwindigkeit; nicht nebenbei mit einem kleinen Push.
- 27.12.2026, Projektleitung: Freigegeben, nach 281, als eigener Push. Die Probe kommt zuerst, auf der gemeinsamen Seite mit 276, 281 und 292; gebaut wird erst, wenn der Nutzer ihr zugestimmt hat. Zeigt sie, dass ein langer Chat am iPhone nicht flüssig mitgeht, bitte vor dem Bau melden. Auch „Zurück“ und Öffnen gleiten, wie angenommen; der Nutzer sieht beides in der Probe. Die Ansicht darunter zählt für 294 nicht als gelesen.
