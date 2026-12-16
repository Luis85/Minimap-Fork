# 50: Wiederaufnahme und barrierearme Bedienung des Chats prüfen

**What to build:** Bei längeren Agentenläufen bleiben Fokus, Entwürfe und Leseposition erhalten.

**Type:** task

**Blocked by:** 47, 48, 49

**Status:** needs-triage

[Entwurf und Prüffälle](../../agent-driven-interactions/specs/chatverlauf.md) · [Prüfrundgang](../../agent-driven-interactions/prototype/auswahlseiten/README.md)

## Abnahmekriterien

- [ ] Langer Stream bei hochgescrolltem Verlauf stiehlt weder Fokus noch Textauswahl. „Zum neuesten Beitrag“, Suche, Anzeigepause und Abbruch sind getrennt bedienbar.
- [ ] Tastatur, schmale Kachel, Vergrößerung, erzwungene Farben, NVDA und VoiceOver prüfen. Statusmeldungen werden ohne Tokenflut angekündigt. Einschränkungen je Plattform dokumentieren.
- [ ] Bei einem Sessionwechsel bleiben Treffer, Entwurf, Lesepunkt, offene Aufgaben und wartende Aktionen ihrem Ursprung zugeordnet. Wiederaufnahme startet keine unbestätigte Aktion.

## Comments
