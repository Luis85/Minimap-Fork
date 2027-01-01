# 358: Nach dem Senden sagt der Chat, was mit der Nachricht geschieht

**What to build:** Die Zeile unter der gesendeten Nachricht nennt Schritt für Schritt, wo sie ist: unterwegs zum Rechner, angekommen und der Agent startet, der Agent denkt nach.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-138 · Verwandt: 217 (Statuszeile ohne Sprung), 296 (Start zeigt seine Schritte), 339 (Ladezeile), 348 (Ladezeichen statt „Senden“), 330 (wartende Nachricht), 359 (schneller senden)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 28.12.2026: „Das senden von nachrichten dauert sehr lange, der nutzer versteht auch schlecht was passiert“

Nach dem Senden steht für Sekunden nur „Wird gesendet“, dann „Arbeitet“. Ob die Nachricht schon am Rechner ist, ob der Agent startet oder ob etwas hängt, ist nicht zu erkennen.

## Was passieren sollte

Man sieht sofort, dass die Nachricht sicher angekommen ist, und danach, worauf man wartet.

## Schritte zum Nachstellen

1. Einen ruhenden Chat am Handy öffnen und eine Nachricht senden.
2. Auf die Zeile unter der Nachricht achten, bis die erste Antwort erscheint.

## Ursache

**Belegt** (nur gelesen):

- „Wird gesendet“ deckt alles ab, bis der Rechner antwortet. Er antwortet aber erst, wenn er Rechte und Anhänge geprüft und den Agenten gestartet hat (`sendPrompt` in `orders.ts`, `startWith` in `native-chat.ts`). Dass die Nachricht längst bei ihm ist, erfährt das Handy vorher nicht.
- Danach steht „Arbeitet“ da, auch solange der Agent noch nichts von sich gegeben hat.
- Beim Start eines neuen Chats gibt es das Gesuchte schon: Der Rechner meldet seine Schritte über dieselbe Kennung (`outcome.ts`, 296). Für Nachrichten in einen vorhandenen Chat wird das nicht genutzt.

## Was in der Zeile steht

| Lage | Text (deutsch / englisch) |
| --- | --- |
| Noch nicht am Rechner | Wird gesendet … / Sending … |
| Am Rechner, der Lauf beginnt | Angekommen, Agent startet … / Received, starting agent … |
| Lauf begonnen, noch keine Ausgabe | Agent denkt nach … / Agent is thinking … |
| Es gibt Ausgabe | wie heute, mit Werkzeug und Laufzeit |
| Sie wartet | der Grund wie heute, etwa ein laufender Auftrag |
| Keine Verbindung | Keine Verbindung, wird erneut versucht … / No connection, retrying … |

## Abnahmekriterien

- [ ] Die Zeile zeigt die Schritte aus der Tabelle in dieser Reihenfolge. Jeder erscheint nur, wenn er wirklich läuft; sehr kurze werden übersprungen, statt aufzublitzen.
  - Prüfung: critical · Komponententest je Lage, deutsch und englisch · Nutzer
- [ ] Der Rechner bestätigt den Eingang, bevor er den Agenten startet. „Angekommen“ heißt: Die Nachricht geht nicht mehr verloren, auch wenn das Handy gesperrt wird oder die Verbindung abreißt.
  - Prüfung: critical · Test am Hauptprozess, Vertragstest
- [ ] Auch wenn das Handy dazwischen neu verbindet, kommt die Nachricht genau einmal an.
  - Prüfung: critical · vorhandene Tests zu 54 und 262, ergänzt um den neuen Schritt
- [ ] Dauert ein Schritt länger als fünf Sekunden, steht dabei, wie lange schon.
  - Prüfung: standard · Komponententest mit gestellter Uhr
- [ ] Lehnt der Rechner sie nach dem Eingang ab, steht der Grund bei der Nachricht, und ihr Text lässt sich wieder ins Feld holen.
  - Prüfung: critical · Komponententest
- [ ] Beim Wechsel der Schritte springt nichts; Höhe und Platz der Zeile bleiben (217).
  - Prüfung: standard · Test im Browser
- [ ] Vorleser hören „angekommen“ und die Antwort, nicht jeden Zwischenschritt.
  - Prüfung: standard · Komponententest
- [ ] Ein Handy mit der vorigen Fassung kann weiter senden.
  - Prüfung: critical · Vertragstest

## Comments

- 28.12.2026, Feedback: Annahme: Gemeint ist das Senden in einen vorhandenen Chat am Handy. Ein neuer Chat zeigt seine Schritte schon.
- 28.12.2026, Projektleitung: Freigegeben, mit 339 und 357 im eigenen Pull Request nach #372, vor 0.1.0.
