# 47: Interaktionen im Chat und Composer bedienen

**What to build:** Interaktionsseiten lassen sich innerhalb des Verlaufs bearbeiten und über den bestehenden Composer kontextbezogen besprechen.

**Type:** task

**Blocked by:** 46, agent-driven-interactions/07

**Status:** needs-triage

[Entwurf und Prüffälle](../../agent-driven-interactions/specs/chatverlauf.md) · [Prüfrundgang](../../agent-driven-interactions/prototype/auswahlseiten/README.md)

## Abnahmekriterien

- [ ] Geführte Schritte, Quiz, Bericht und Entscheidung verwenden dieselbe ID und Revision wie die Übersicht. Kein Pflichtwechsel aus dem Chat. Die Großansicht erhält Auswahl, Markierung und Rücksprung.
- [ ] Plus-Menü und Rückfrage unterscheiden Nachricht, eigenen Antwortentwurf und Interaktionsauftrag. Escape stellt den alten Entwurf samt Anhängen wieder her. Enter vergibt niemals Rechte.
- [ ] Nur ausdrücklich freigegebene Felder erreichen die Session. Tests prüfen veraltete Bindungen, Beobachter, unterbrochene Verbindung, Warteschlange und zwei gleichzeitig offene Seiten.

## Comments
