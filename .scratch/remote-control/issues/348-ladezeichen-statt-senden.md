---
stage: verify
---

# 348: Ein Ladezeichen statt „Senden“, solange die Session nicht bereit ist

**What to build:** Lädt eine Session noch oder ist sie nicht bereit, dreht sich an der Stelle des Sendeknopfs ein Ladezeichen, am Rechner und am Handy.

**Type:** task

**Status:** ready-for-agent

Verwandt: 313 (Ursache des Einfrierens)

## Was passiert

Der Nutzer, 28.12.2026: „das hochfahren/laden einer session dauert auch auf dem pc sehr lange, die app sieht dann wie eingefroren aus, wir brauchen einen loading indicator der den send button ersetzt wenn immer die session lädt oder nicht bereit ist“.

## Abnahmekriterien

- [x] Am Rechner dreht sich das Ladezeichen, solange das Gespräch oder die Modelle laden, ein Auftrag angenommen wird oder eine beendete Session wieder aufgenommen wird.
  - Prüfung: standard · Unit-Test · Nutzer
- [x] Am Handy dreht es sich, bis der Rechner den Stand des Chats geschickt hat, während ein Auftrag unterwegs ist und solange die Verbindung fehlt.
  - Prüfung: standard · Unit-Test · Nutzer
- [x] Es steht genau an der Stelle von „Senden“ und „Unterbrechen“, nie daneben. Arbeitet der Agent, steht dort am Handy „Unterbrechen“.
  - Prüfung: standard · Unit-Test
- [x] Meldet die Session einen Fehler, dreht sich nichts weiter; dann steht der Fehler da.
  - Prüfung: standard · Review
- [x] Mit weniger Bewegung steht das Zeichen still. Screenreader hören „beschäftigt“.
  - Prüfung: standard · Review

## Comments

- 28.12.2026, Umsetzung: Gebaut in #372. Tests: `NativeChat.test.ts`, `PhoneComposer.test.ts`. Die Seitenleiste am Rechner zeigt es auch, während sie den Anbieter prüft. Bilder in der echten App fehlen; der Nutzer sieht es nach dem Update.
