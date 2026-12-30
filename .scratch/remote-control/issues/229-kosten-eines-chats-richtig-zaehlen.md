---
stage: verify
---

# 229: „Mehr zum Chat“ zeigt die Kosten vielfach zu hoch

**What to build:** Die Kosten in „Mehr zum Chat“ stimmen mit dem überein, was der Chat nach Angabe der CLI gekostet hat.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-034 · Verwandt: 221 („Mehr zum Chat“), kosten/21 (Kontingente und Vorgaben)

## Was passiert

Auf einem Bildschirmfoto des Nutzers vom 26.12.2026 stehen für einen Chat mit 41 Aufträgen Kosten von 474,24 $. Aufgefallen ist es Feedback beim Ansehen, der Nutzer hat es nicht gemeldet.

## Was passieren sollte

Es stehen rund 22 $ da.

**Nutzen:** Niemand erschrickt über eine falsche Zahl oder richtet seine Arbeit danach.

## Schritte zum Nachstellen

1. In einem Chat mit Claude mehrere Aufträge nacheinander senden.
2. Nach jedem Auftrag „Mehr zum Chat“ öffnen und die Kosten notieren. Sie wachsen viel schneller, als ein einzelner Auftrag kostet.

## Ursache

**Belegt** (Code und die gespeicherten Läufe dieses Chats gelesen):

- `about.ts` addiert `costUSD` aller Läufe.
- Der gespeicherte Wert ist aber schon die laufende Summe der Session: Über 40 Läufe steigt er ohne Ausnahme von 0,17 auf 22,07 $. Die Summe dieser Zwischenstände ist genau 474,24 $.
- Der Wert kommt aus `total_cost_usd` der CLI (`output.ts`).
- Ein- und ausgehende Token sind dagegen Werte je Lauf; sie schwanken auf und ab.

**Vermutet:** Andere Stellen, die `costUSD` je Lauf zeigen oder addieren, sind ebenso betroffen, etwa `harness-details/turns.ts` und `src/shared/harness/turns.ts`. Ob der Wert je Modell (`meter.ts`) auch laufend zählt, ist nicht geprüft.

## Abnahmekriterien

- [x] Ein Test mit steigenden Zwischenständen, etwa 0,17, 0,21 und 0,90, zeigt 0,90 und nicht 1,28. Er schlägt vor der Änderung fehl.
  - Prüfung: critical · Unit-Test
- [x] Beginnt die Zählung neu, weil ein Wert kleiner ist als der davor, zählen beide Abschnitte zusammen.
  - Prüfung: critical · Unit-Test
- [ ] Bei einem Zweig zählen die Kosten seines Ursprungs nicht noch einmal, oder die Anzeige sagt, dass sie enthalten sind.
  - Prüfung: standard · Unit-Test
- [x] Anbieter, die je Lauf melden, werden weiter addiert. Welcher wie zählt, steht beim Adapter.
  - Prüfung: critical · Unit-Test je Anbieter
- [x] Alle übrigen Stellen, die `costUSD` je Lauf zeigen oder addieren, sind geprüft; das Ergebnis steht in den Comments.
  - Prüfung: review · Codesuche
- [x] Schon gespeicherte Chats zeigen danach den richtigen Wert, ohne dass Daten geändert werden.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Projektleitung: Angenommen, vor 230, zusammen mit 219. Bitte die vermuteten anderen Stellen mitprüfen.
- 26.12.2026, Umsetzung: Gebaut, wartet auf die CI.
  - **Wer wie zählt:** Nur Claude meldet Kosten, und zwar als laufende Summe der Session, auch je Modell. Gelesen in den gespeicherten Chats: kein einziger Wert fällt. Codex, Gemini und Ollama melden keine; käme eine, zählte sie je Lauf. Die Regel steht in `src/shared/sessions/native-cost.ts` und beim Adapter in `usage-events.ts`.
  - **Zweige:** Ein Zweig ist bei Claude eine eigene Session und beginnt bei seinem eigenen Betrag (gelesen: Ursprung 7,88 $, erster Wert im Zweig 0,25 $). Der Ursprung zählt also nicht doppelt.
  - **Andere Stellen:** Die Laufdetails am Rechner waren ebenso betroffen: Liste, Summen, Vergleich, Bericht, Bild und Kosten je Modell zeigten bei jedem Lauf die Summe bis dahin. Jetzt steht dort, was der Lauf allein kostete. Die Seite „Kosten“ rechnet aus den Dateien der CLI und nimmt schon immer den letzten Stand; sie bleibt.
  - **Grenze:** Endet ein Lauf ohne Meldung, etwa nach einem Abbruch, stehen seine Kosten beim nächsten. Die Summe des Chats stimmt trotzdem.
  - Gespeicherte Daten bleiben unverändert. Die Tests schlugen vorher fehl (1,28 statt 0,90 $).
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Offen: Dass ein Zweig seinen Ursprung nicht mitzählt, ist an gespeicherten Chats gelesen, hat aber keinen eigenen Test.
