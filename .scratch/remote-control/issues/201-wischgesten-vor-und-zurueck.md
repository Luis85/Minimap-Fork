---
stage: verify
---

# 201: Wischgesten für Vor und Zurück in der Homescreen-App

**What to build:** Vom Homescreen gestartet, geht die Handyseite mit einem Wisch vom linken Rand eine Ansicht zurück und mit einem Wisch vom rechten Rand wieder vor.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-002 · Verwandt: 18 (Zurück-Geste und Neuladen), 37 (ein Weg zurück), 47 (Aufbau wie iOS-App)

## Anlass

Vom Nutzer am 26.12.2026: „Ich brauche wischgesten für vor und zurück. Ich habe remote control auf meinem homescreen installiert, habe keine wischgesten“

**Nutzen:** Zurück und vor geht mit dem Daumen, ohne nach dem Knopf oben links zu greifen, wie in anderen Apps.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):**

- Die Handyseite hat keine eigene Wischgeste. `src/renderer/src/phone/composables/use-route.ts` legt Einträge im Browserverlauf an und reagiert auf `popstate`; die Geste selbst muss der Browser liefern.
- Der Weg nach vorn ist vorbereitet: Nach „Zurück“ bleiben die späteren Stellen in der Liste, und `popstate` führt auch dorthin.
- Installiert läuft die Seite als `standalone` (`src/main/adapters/remote-control/install.ts`), also ohne die Knöpfe des Browsers.
- Ticket 18 hat die Zurück-Geste nur mit `popstate` im Test belegt und nennt sie in Safari ungeprüft.
- `hold()` in `use-visible-area.ts` unterdrückt Wische nur bei offener Tastatur und nur dort, wo nichts rollt.

**Vermutet:**

- Das Gerät ist ein iPhone, und iOS liefert die Geste in der installierten App hier nicht. Warum, ist offen; zuerst am Gerät prüfen, ob sie ganz fehlt oder nur in manchen Ansichten.

## Abnahmekriterien

- [ ] In der installierten App auf dem iPhone führt ein Wisch vom linken Rand eine Ansicht zurück, aus Chat, Mindmap, Pull Request, Inbox und Einstellungen, zur selben Stelle wie der Knopf „Zurück“.
  - Prüfung: standard · Komponententest, dazu am iPhone vom Homescreen · manual
- [ ] Ein Wisch vom rechten Rand führt danach wieder vor. Gibt es kein Vor oder Zurück, geschieht nichts, und die App bleibt offen.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Ein Wisch bewegt immer genau eine Ansicht, auch in Safari und auf Android, wo Browser oder System die Geste selbst liefern.
  - Prüfung: standard · Komponententest, dazu in Safari und auf Android · manual
- [ ] Senkrechtes Rollen, seitlich rollende Codeblöcke, Tabellen und Filter, die Mindmap und das Markieren von Text lösen keinen Wechsel aus.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Der Wisch ist beim Ziehen zu sehen und lässt sich abbrechen; mit „Bewegung reduzieren“ wechselt die Ansicht ohne Animation.
  - Prüfung: review · am iPhone · manual
- [x] Leseposition und angefangener Text bleiben beim Vor und Zurück erhalten.
  - Prüfung: standard · Komponententest · manual
- [ ] Der Knopf „Zurück“ bleibt; die Geste ist nie der einzige Weg.
  - Prüfung: review · Ansicht bei 320 und 390 px · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Der Wisch beginnt am Bildschirmrand, nicht mitten im Inhalt, damit er seitliches Rollen nicht stört. Er wechselt nicht zwischen den Reitern am unteren Rand.
- 26.12.2026, Projektleitung: angenommen. Kommt nach dem Update-Dienst, weil die Geste am iPhone in mehreren Runden abgestimmt werden muss.
- 26.12.2026, Umsetzung: gebaut. Der Wisch beginnt in den äußeren 24 px und gilt ab 72 px oder als schneller Zug; ein Pfeil kommt mit dem Finger ins Bild und füllt sich, sobald der Wisch gilt. Links führt er denselben Weg wie der Knopf „Zurück“, rechts wieder vor, wenn dort eine Ansicht offen war; zwischen den Reitern wechselt er nicht. Die Geste gibt es nur in der installierten App auf iPhone und iPad; in Safari und auf Android bleibt es bei der des Browsers. Beginnt der Finger am Rand auf einem Codeblock oder der Mindmap, gewinnt der Rand, außer der Browser rollt schon. Leseposition und angefangener Text bleiben erhalten; wer am Ende eines Gesprächs las, steht wieder am Ende. Tests: `Swipe.test.ts`, `frame/edge-swipe.node.test.ts`. Ob iOS in der installierten App selbst eine Geste liefert, ist weiter ungeprüft; täte es das, bräche sie die eigene ab. Am iPhone abzustimmen: Randbreite und Weg.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `1d16a9c7a0` ([Lauf 51982368157](https://github.com/MichaelKayos/Minimap/actions/runs/51982368157)) mit Unit-Tests und E2E unter Linux. Die übrigen Kriterien sind offen: Der Komponententest prüft Chat und Pull Request, Mindmap, Inbox und Einstellungen nutzen denselben Weg, sind aber nicht einzeln geprüft. Das iPhone, Safari und Android sowie die Bilder bei 320 und 390 px fehlen noch.
