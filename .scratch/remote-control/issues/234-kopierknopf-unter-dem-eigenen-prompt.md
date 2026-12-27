# 234: Der Kopierknopf steht rechts unter der eigenen Nachricht

**What to build:** Das Zeichen zum Kopieren steht bei eigenen Nachrichten unter der Blase, bündig mit ihrem rechten Rand, statt links daneben.

**Type:** task

**Status:** resolved

Meldung: FB-038 · Verwandt: 205 (Kopieren), 217 (Statuszeile nach dem Senden), 218 (Verlauf bleibt ruhig), 227 (Bilder im Verlauf), 134 (Chat nach dem Zielbild)

## Anlass

Der Nutzer am 27.12.2026: „der Clipboard button im chatverlauf von meinen prompts sollten unten rechts vom prompt stehen“.

**Nutzen:** Der Knopf liegt dort, wo der Daumen ist und wo man ihn auch bei Antworten findet: unter dem Text.

## Befund

**Belegt** (nur gelesen, `ChatMessage.vue`): Der Knopf steht in derselben Zeile links neben der Blase, an deren Oberkante. Die Blase ist dafür 44 px schmaler, als sie sein könnte. Bei fertigen Antworten steht Kopieren schon darunter.

## Abnahmekriterien

- [ ] Bei jeder eigenen Nachricht steht das Zeichen direkt unter der Blase, bündig mit ihrem rechten Rand, bei einer Zeile wie bei vielen.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [ ] Links neben der Blase bleibt kein leerer Platz für den Knopf; lange Nachrichten dürfen entsprechend breiter werden.
  - Prüfung: standard · Test im Browser
- [ ] Das Ziel misst mindestens 44 px, überlappt weder Text noch Nachbarn, und der Abstand zur Antwort wächst sichtbar um höchstens 24 px.
  - Prüfung: standard · Test im Browser, der misst
- [ ] Beim Senden und Ankommen springt nichts: Der Platz des Knopfs steht von Anfang an fest, auch neben der Statuszeile (217).
  - Prüfung: critical · vorhandener Test im Browser aus 217 und 218
- [x] Hängen Bilder oder Dateien an der Nachricht, stehen sie bei der Blase und der Knopf darunter.
  - Prüfung: standard · Komponententest und Bild
- [x] Kopiert wird derselbe Text wie bisher; der Haken und die Meldung beim Scheitern bleiben und ragen nicht aus dem Bild.
  - Prüfung: standard · vorhandene Tests aus 205

## Comments

- 27.12.2026, Feedback: Annahme: „Unten rechts vom Prompt“ heißt unter der Blase am rechten Rand, nicht rechts neben ihr; dort ist kein Platz.
- 27.12.2026, Projektleitung: Angenommen, zusammen mit 233.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b0d2c70f12` (https://github.com/MichaelKayos/Minimap/actions/runs/52027134511). Offen: Lage, Breite, Abstand und Ruhe beim Senden. Sie sind an Bildern und im Browser angesehen, haben aber keinen Test in der CI, der misst; dazu das iPhone.
- 27.12.2026, Projektleitung: Der Nutzer hat `b0d2c70f12` am Handy angesehen: „passt alles“. Maße und Ruhe beim Senden hat er nicht eigens genannt.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen. Bewusst ungeprüft geblieben: Maße, Abstand und Ruhe beim Senden haben keinen messenden Test.
