# 13: `formatTurnPrompt` schneidet mitten in einem Zeichen ab

**What to build:** `formatTurnPrompt` (`src/main/adapters/turn-stream.ts:40`) kürzt den Prompt des Agenten-Turns nach 64 KiB Bytes und kann dabei eine UTF-8-Folge teilen; das Ende des Prompts mit dem Auftrag fällt weg.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

`formatTurnPrompt` (`src/main/adapters/turn-stream.ts:40`) kürzt den Prompt des Agenten-Turns nach 64 KiB Bytes und kann dabei eine UTF-8-Folge teilen; das Ende des Prompts mit dem Auftrag fällt weg.

## Was passieren sollte

Gekürzt wird an einer Zeichengrenze, mit Kopf, Ende und `[…]` (Spec, Abschnitt „Schutzsatz und Kürzen“). Die Behebung wartet nicht auf das Prompt-Modul; 17 übernimmt sie dann in den Schutzsatz.

## Schritte zum Nachstellen

1. Einen Inbox- oder Autopilot-Turn mit einem Prompt über 64 KiB starten, dessen Grenze in einem Mehrbytezeichen liegt.
2. Den stdin-Inhalt des Fake-Claude ansehen: am Ende steht `U+FFFD`, der Auftrag am Ende fehlt.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach: ein Prompt mit einem Mehrbytezeichen (etwa „ü“ oder ein Emoji) über der Grenze ergibt heute ein Ersatzzeichen `U+FFFD` am Ende; nach der Behebung endet der Text an einer Zeichengrenze.
  - Prüfung: standard · neuer Unit-Test `tests/unit/main/adapters/turn-stream.test.ts`, vor der Behebung rot · manual
- [ ] Gekürzt wird Kopf + Ende mit einer sichtbaren Marke `[…]` dazwischen, wie `agent-inbox/managed-context.ts`; `PROVIDER_CONTEXT` am Anfang und das Ende des Prompts bleiben; das Ergebnis bleibt unter 64 KiB Bytes.
  - Prüfung: standard · Unit-Test: Länge in Bytes, Anfang, Ende und Marke · manual
- [ ] Claude (stdin) und `agy` (`--print=`) nehmen dieselbe Behebung; `claude-provider/turns.test.ts` und `gemini-provider/turns.test.ts` bleiben grün.
  - Prüfung: standard · bestehende Tests · manual
- [ ] Die Schritte zum Nachstellen zeigen den Fehler nicht mehr.
  - Prüfung: standard · Schritte mit Fake-Claude nachgestellt · manual

## Comments
- 2026-12-21 (Umsetzung, Writer): `formatTurnPrompt` kürzt jetzt an einer Zeichengrenze (Kopf mit `PROVIDER_CONTEXT`, Marke `[…]`, Ende, unter 64 KiB Bytes); neuer Test `tests/unit/main/adapters/turn-stream.test.ts` war vorher rot (4 von 5). Claude- und Gemini-Turn-Tests grün.
