---
stage: verify
resolved_from: ready-for-agent
---

# 206: Eine Antwort mit Daumen hoch oder runter beantworten

**What to build:** Unter der neuesten Antwort im Chat stehen Daumen hoch und Daumen runter; ein Tipper schickt dem Agenten „accepted“ oder „denied“ als Nachricht.

**Type:** task

**Status:** resolved

Meldung: FB-008 · Verwandt: 28 und 205 (Aktionen unter einer Antwort), 64 (Nachricht nach dem Lauf), 70 (Abzweigen)

## Anlass

Vom Nutzer am 26.12.2026: „ich möchte unter der antwort eines llms accept/deny buttons mit thumbs-up/down haben. Beide prompten das llm mit „accepted“ / „denied“.“

**Nutzen:** Agenten enden oft mit einem Vorschlag oder einer Ja-Nein-Frage. Am Handy geht die Antwort dann mit einem Tipper, ohne Tastatur.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):**

- Solche Knöpfe gibt es noch nicht, auch kein Ticket dazu.
- Unter einer fertigen Antwort steht schon eine Zeile mit „Antwort kopieren“ und „Abzweigen“ (`more` in `src/renderer/src/phone/components/chat/ChatMessage.vue:39`).
- Diese Zeile erscheint an der letzten Antwort jedes Auftrags (`closes` in `src/renderer/src/phone/chat/chat-rows.ts`), also auch an älteren.

## Abnahmekriterien

- [x] Unter der neuesten fertigen Antwort stehen Daumen hoch und Daumen runter. Ältere Antworten und eine Antwort, an der der Agent noch arbeitet, haben sie nicht.
  - Prüfung: standard · Komponententest · manual
- [x] Daumen hoch sendet genau „accepted“, Daumen runter genau „denied“, in jeder Sprache der App. Die Nachricht steht wie jede andere im Verlauf, und der Agent antwortet darauf.
  - Prüfung: standard · Komponententest · manual
- [x] Ein Tipper sendet sofort und genau einmal, auch bei doppeltem Tippen oder nach einem Verbindungsabriss. Danach verschwinden beide Knöpfe; kommt die Nachricht nicht an, sind sie wieder da, und der Grund steht da.
  - Prüfung: critical · Komponententest · manual
- [x] Ein angefangener Text, seine Anhänge und eine gewählte Stelle zum Abzweigen bleiben im Eingabefeld unverändert.
  - Prüfung: standard · Komponententest · manual
- [x] Die Daumen beantworten nie eine Freigabe. Wartet eine Freigabe oder eine Frage mit eigener Auswahl, fehlen sie.
  - Prüfung: critical · Komponententest · manual
- [x] Wo das Handy nicht schreiben darf oder kann, fehlen sie.
  - Prüfung: standard · Komponententest · manual
- [x] Beide haben einen Namen für Vorleser, der sagt, was gesendet wird. Die ganze Zeile passt bei 390 und 320 px, und jedes Ziel misst mindestens 44 px.
  - Prüfung: review · Komponententest und Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Gilt zuerst für die Handyseite. Nur die neueste Antwort bekommt die Daumen, weil ein bloßes „accepted“ sonst im Gespräch den falschen Bezug hätte. Ohne Rückfrage vor dem Senden.
- 26.12.2026, Projektleitung: angenommen, samt Annahmen. Kommt nach 207 und 202, weil alle drei das Senden ändern.
- 26.12.2026, Umsetzung: Gebaut. Die Daumen stehen rechts in der Zeile unter der neuesten fertigen Antwort (`VerdictButtons.vue`) und senden „accepted“ oder „denied“ als gewöhnliche Nachricht. Sie fehlen, solange etwas läuft, wartet, eine Freigabe oder Frage offen ist, der letzte Lauf abbrach oder das Handy nicht schreiben kann (`takesVerdict`). Bleibt offen, ob der Tipper ankam, geht der nächste mit derselben Kennung. Gemessen im Browser: jedes Ziel 44 px, die Zeile passt samt „Abzweigen“ bei 390 und 320 px; auf 320 px zeigt „Antwort kopieren“ neben den Daumen nur sein Zeichen. Tests: `tests/unit/renderer/src/phone/Verdict.test.ts`. Offen von Hand: iPhone und VoiceOver.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `5fe98d415e` ([Lauf 51973853913](https://github.com/MichaelKayos/Minimap/actions/runs/51973853913)) mit Unit-Tests und E2E unter Linux. Die Tests mit Bild und Datei (`Images.test.ts`) kamen danach dazu und sind örtlich grün.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 58 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
