# 126: Dauerhaft rote Fälle unter macOS klären

**What to build:** Der Nachtlauf unter macOS ist wieder aussagekräftig: Jeder heute dauerhaft rote Fall ist erklärt und behoben.

**Type:** bug

**Status:** ready-for-agent

## Befund

- `eigenschaften/kern-ohne-fenster.e2e.mjs:252`, „Kein einzelnes Signal und kein Beenden von anderer Seite beendet sie“ (GitHub #420): Die zweite Ablehnung bleibt 30 s aus. Auch in der Wiederholung rot, Lauf 53211941754, Versuch 2, Job 164800178900.
- `eigenschaften/sessions-ohne-fenster.e2e.mjs:141`, „Fehlt Claude Code, endet der Kern mit dem Terminal“ (GitHub #422). Nachtlauf 53228305525 auf `cf634144f8`.
- Rauchtest im Browser: acht Fälle (GitHub #316), auf `main` rot seit 31. Dezember 2026.

Alle drei gab es vor dem Hauptprojekt #472. #472 hat `src/main/quit` geändert, ist aber nicht die Ursache.

**Gemessen am 2. Januar 2027** (Lauf 53265421647, vier Intel-Macs, beide Stände abwechselnd auf demselben Rechner):

| Fall | `b12968a31a`, vor #472 | `06991be7c1`, mit #472 |
| --- | --- | --- |
| #420, kern-ohne-fenster | 16 von 16 rot | 14 von 14 rot |
| #422, sessions-ohne-fenster:141 | 16 von 16 rot | 13 von 14 rot |
| sessions-ohne-fenster:101 | 2 von 16 rot | 1 von 14 rot |

Beide Fälle sind also dauerhaft rot und lassen sich verlässlich nachstellen. Der dritte ist neu und selten.

## Abnahmekriterien

- [x] #420 und #422 sind auf `06991be7c1` und `b12968a31a` gemessen, abwechselnd auf demselben Rechner; das Ergebnis steht hier.
  - Prüfung: standard · CI-Lauf · manual
  - Beleg: test · Messreihe im Befund, CI-Lauf 53265421647
- [ ] Je Fall ist die Ursache benannt, mit einem Test, der sie zeigt: Fehler der App oder des Tests.
  - Prüfung: critical · Test vor der Behebung rot
- [ ] Ein Beenden von außen beendet unter macOS keine laufende Arbeit.
  - Prüfung: critical · E2E unter macOS, 20-mal grün
- [ ] Der Rauchtest im Browser ist unter macOS grün, ohne dass ein Fall übersprungen wird.
  - Prüfung: standard · CI-Lauf

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vor den ersten Mac-Nutzertests klären.
- 2027-01-02: Gemessen. Ein Job endete an seiner Zeitgrenze, darum 14 statt 16 Durchgänge mit #472. Apple Silicon, ein Rechner mit vier Durchgängen je Stand, zeigt dasselbe: #420 in allen acht rot, #422 in sieben von acht (vor #472 einmal grün), der dritte Fall einmal. Weil die Fälle dauerhaft rot sind, ist das Ticket baubar; der Nachweis geht über die CI.
