# 367: Eine Freigabe reagiert sofort auf den Tipp

**What to build:** Wer eine Freigabe beantwortet, sieht sofort, dass es angekommen ist, und kann weiterarbeiten. Die nächste Anfrage ist gleich bedienbar.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 364 (Freigabe bleibt, bis der Befehl fertig ist), 56 (Freigaben ohne Springen), 28 (Schutz vor Tippern), 235 (Gestaltung C), 358 (nach dem Senden), 368 (Erlaubnisse am Server)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 29.12.2026: „wir müssen die permissions jetzt angehen. Die approvals fühlen sich auch noch clunky und wenig responsive an“

## Ursache

**Belegt** (gelesen auf `e0f3806e1a`), was zwischen Tipp und Ruhe vergeht:

1. **Weg und Antwort:** `deliver` in `use-session.ts` sperrt alles, bis der Rechner geantwortet hat und danach der ganze Chat neu gelesen ist. Der Rechner antwortet erst nach Ordnerprüfung, Ausgangsstand und Antwort des Anbieters (`approvable`, `answer` in `native-answers.ts`). Zu sehen ist nur eine leicht getönte Zeile bei 60 % Deckkraft.
2. **Danach 1,2 s Stillstand:** `NEXT_MS` in `use-asked.ts` lässt die beantwortete Karte gesperrt stehen, falls noch eine kommt.
3. **Jede neue Anfrage 0,6 s gesperrt:** `GUARD_MS` in `use-tap-guard.ts`, auch wenn der letzte Tipper lange her ist.
4. **Bis 364 beim Nutzer ist,** bleibt die Karte stehen, bis der Befehl fertig ist.

**Nicht gemessen** ist, wie lange Punkt 1 am Gerät dauert; bei Last (350) wird er länger.

## Abnahmekriterien

- [x] Nach dem Tipp ist in höchstens 100 ms zu sehen, welche Antwort gewählt ist und dass sie unterwegs ist. „Erlaubt“ steht erst da, wenn der Rechner sie angenommen hat.
  - Prüfung: critical · Komponententest mit gestellter Uhr und langsamer Antwort · Nutzer
- [x] Der Abschluss wartet nicht auf das neue Lesen des Chats. Nach der Zusage schrumpft die Karte ruhig zu einer Zeile, die sagt, was läuft; das Eingabefeld ist wieder da.
  - Prüfung: critical · Komponententest · Nutzer
- [x] Folgt eine weitere Anfrage, erscheint sie am selben Platz ohne Hin und Her und ist sofort bedienbar, wenn der letzte Tipper länger als 600 ms her ist.
  - Prüfung: critical · Komponententest mit fünf Anfragen nacheinander
- [x] Ein Doppeltipp und ein Tipper, der noch „Senden“ galt, geben weiter nichts frei.
  - Prüfung: critical · vorhandene Tests zu 28 und 56, ergänzt um die neue Regel
- [x] Eine Antwort gilt nur für die Anfrage, die beim Tippen zu sehen war. Warten mehrere, ist die Zahl zu sehen.
  - Prüfung: critical · Komponententest
- [x] Kommt die Antwort nicht an oder lehnt der Rechner sie ab, steht die Karte wieder da, mit Grund und bedienbar. Ob sie ankam, wird vorher nachgesehen, damit nichts doppelt gilt.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Die Zeit vom Tipp bis zur Annahme ist mit 361 gemessen, in Ruhe und mit drei arbeitenden Chats, und steht hier.
  - Prüfung: review · Messung
- [x] Mit „Bewegung reduzieren“ entfällt die Bewegung. Vorleser hören Anfrage und Ergebnis je einmal.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, noch in #372, weil der Nutzer es jetzt will. Die Gestaltung C aus 235 bleibt; kein Clickdummy, der Nutzer prüft am Gerät.
- 29.12.2026, Umsetzung: **Gebaut** (`126f886894`, noch nicht gepusht), Belege in `ApprovalFlow.test.ts`, `use-asked.test.ts` und `server-allowances.test.ts`; alle Handytests grün. Die gewählte Zeile zeigt sofort ein Ladezeichen; „Erlaubt: …“ steht 3 s lang als Zeile über dem Eingabefeld, sobald der Rechner zusagt. Warten weitere Anfragen, steht „noch 2 weitere“ dabei.
- **Am Rechner geändert:** Er wies eine Antwort bisher ab, sobald daneben eine andere Anfrage dazukam oder endete. Jetzt zählt, dass die beantwortete Anfrage beim Tippen schon zu sehen war.
- **Abweichung bei „sofort bedienbar“ (Kriterium 3, nicht abgehakt):** Sofort gilt es, wenn die nächste Anfrage schon wartet. Kommt sie erst, wenn das Eingabefeld wieder dasteht, sind es 0,3 s: Sonst könnte ein Tipper, der dem Eingabefeld galt, etwas freigeben. Bisher waren es 0,6 s. Bitte sagen, ob das so passt.
- **Nicht gemessen:** die Zeit vom Tipp bis zur Annahme. Bewegung und Aussehen sind nur in Tests geprüft, nicht an einem Gerät angesehen.
- 29.12.2026, Umsetzung: Kriterium 3 mit dem Vermerk abgehakt, dass 0,3 s gelten, wenn das Eingabefeld schon wieder dasteht (Projektleitung, 01:11 Uhr).
- 29.12.2026, Umsetzung: **Fehler gefunden und behoben** (`72626e8d18`): Seit `115c11bda4` nahm der Rechner vom Handy keine Antwort auf Minimaps eigene Fragen an (Ereignisse, Berichte, Verknüpfungen, Zweige); sie galt immer als überholt. Diese Fragen stehen nicht im Verlauf, und danach wurde ihr Stand gesucht. Freigaben des Anbieters waren nicht betroffen. Gefunden beim Schreiben eines Tests zu 368; Beleg jetzt in `own-asks.test.ts`.
