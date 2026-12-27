# 263: Nach dem Senden steht der Chat am Ende

**What to build:** Schickt der Nutzer eine Nachricht ab, rollt der Verlauf ans Ende, auch wenn er vorher weiter oben las. Die eigene Nachricht und die beginnende Antwort sind zu sehen.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-065 · Verwandt: 202 (Senden klappt das Eingabefeld ein, legte das heutige Verhalten fest), 28 (Verlauf folgt dem Ende), 218, 219 (Verlauf bleibt ruhig), 251, 262 (wartende Nachrichten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „Wenn ich einen prompt abschicke, scrollt der chat nicht ans ende“

## Was passieren sollte

Senden heißt: Es geht unten weiter. Der Verlauf steht danach am Ende und folgt der Antwort.

## Schritte zum Nachstellen

1. Am iPhone in einem langen Chat etwas nach oben rollen.
2. Eine Nachricht schreiben und senden.
3. Der Verlauf bleibt stehen; die Nachricht steht unterhalb des Bildes.

## Ursache

**Belegt** (nur gelesen, `use-chat-scroll.ts`): Beim Senden rollt der Verlauf nur dann ans Ende, wenn der Leser schon dort stand (`atEnd`). Sonst merkt er sich nur, dass unten etwas Neues ist. Das ist so gewollt: „Wer weiter oben las, behält seine Stelle“ steht als Kriterium in 202 und kam von mir, nicht vom Nutzer.

**Vermutet:** Es trifft auch, wer glaubt, am Ende zu stehen. Öffnet sich das Eingabefeld mit der Tastatur, kann der Verlauf schon als „weiter oben“ gelten.

## Abnahmekriterien

- [ ] Nach dem Senden steht der Verlauf am Ende, egal wo der Leser vorher war. Die eigene Nachricht ist zu sehen, und die Antwort bleibt im Bild, während sie wächst.
  - Prüfung: standard · Test im Browser · Nutzer
- [ ] Das gilt auch für eine Nachricht, die erst wartet, für Daumen und Fragezeichen und bei offener Tastatur, langem Text und Bildern.
  - Prüfung: standard · Test im Browser je Fall
- [ ] Es gibt eine Bewegung zum Ende und kein Springen, auch während die Tastatur zugeht.
  - Prüfung: review · Messung im Browser, am iPhone · Nutzer
- [x] Rollt der Nutzer danach selbst nach oben, bleibt er dort; nur ein neues Senden bringt ihn wieder ans Ende.
  - Prüfung: standard · Test im Browser
- [x] Ohne eigenes Senden bleibt es wie heute: Wer weiter oben liest, wird durch neue Antworten oder Weckungen nicht verschoben.
  - Prüfung: standard · Test im Browser

## Comments

- 27.12.2026, Feedback: Der dritte Teil des Kriteriums zur Leseposition in 202 gilt damit nicht mehr.
- 27.12.2026, Projektleitung: Freigegeben, mit dem nächsten Push am Handy (254, 255, 260, 261). 251 und 262 sind schon gepusht; das Rollen gilt auch für Nachrichten, die erst warten. Das Kriterium aus 202 zur Leseposition nach dem Senden ist damit abgelöst.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus. Senden führt immer ans Ende.
  - **Im Browser gemessen** (390 und 320 px, Nachricht läuft oder wartet, Tastatur als kleineres Fenster nachgestellt): Der Verlauf steht nach dem Senden am Ende und folgt der wachsenden Antwort. Rollt man danach hoch, bleibt er dort.
  - Es ist ein Schritt ans Ende, kein langsames Gleiten: Das käme der wachsenden Antwort in die Quere.
  - **Nicht einzeln gemessen:** Daumen, Fragezeichen und Bilder. Sie gehen denselben Weg. Die echte Tastatur bleibt am iPhone zu prüfen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 4, 5 belegt. Offen: 2: Daumen, Fragezeichen und Bilder nicht einzeln gemessen. 1, 3: iPhone.
