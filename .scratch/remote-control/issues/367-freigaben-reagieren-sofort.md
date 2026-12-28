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

- [ ] Nach dem Tipp ist in höchstens 100 ms zu sehen, welche Antwort gewählt ist und dass sie unterwegs ist. „Erlaubt“ steht erst da, wenn der Rechner sie angenommen hat.
  - Prüfung: critical · Komponententest mit gestellter Uhr und langsamer Antwort · Nutzer
- [ ] Der Abschluss wartet nicht auf das neue Lesen des Chats. Nach der Zusage schrumpft die Karte ruhig zu einer Zeile, die sagt, was läuft; das Eingabefeld ist wieder da.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Folgt eine weitere Anfrage, erscheint sie am selben Platz ohne Hin und Her und ist sofort bedienbar, wenn der letzte Tipper länger als 600 ms her ist.
  - Prüfung: critical · Komponententest mit fünf Anfragen nacheinander
- [ ] Ein Doppeltipp und ein Tipper, der noch „Senden“ galt, geben weiter nichts frei.
  - Prüfung: critical · vorhandene Tests zu 28 und 56, ergänzt um die neue Regel
- [ ] Eine Antwort gilt nur für die Anfrage, die beim Tippen zu sehen war. Warten mehrere, ist die Zahl zu sehen.
  - Prüfung: critical · Komponententest
- [ ] Kommt die Antwort nicht an oder lehnt der Rechner sie ab, steht die Karte wieder da, mit Grund und bedienbar. Ob sie ankam, wird vorher nachgesehen, damit nichts doppelt gilt.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Die Zeit vom Tipp bis zur Annahme ist mit 361 gemessen, in Ruhe und mit drei arbeitenden Chats, und steht hier.
  - Prüfung: review · Messung
- [ ] Mit „Bewegung reduzieren“ entfällt die Bewegung. Vorleser hören Anfrage und Ergebnis je einmal.
  - Prüfung: standard · Komponententest

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, noch in #372, weil der Nutzer es jetzt will. Die Gestaltung C aus 235 bleibt; kein Clickdummy, der Nutzer prüft am Gerät.
