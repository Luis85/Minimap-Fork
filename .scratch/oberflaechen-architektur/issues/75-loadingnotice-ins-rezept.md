# 75: `LoadingNotice` ins Rezept und in `AGENTS.md`

**What to build:** Die Rezepte und `AGENTS.md` nennen `ui/LoadingNotice.vue` als den Weg, einen Ladezustand zu zeigen.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Komponenten-Bibliothek des Rahmens](../specs/komponenten-bibliothek.md) · ohne Gate · Entscheidung 12

Nur Doku: Bestehende Stellen ändert das Ticket nicht.

## Abnahmekriterien

- [ ] `docs/howto/ansicht-im-hauptbereich.md` und `docs/howto/dialog.md` nennen `ui/LoadingNotice.vue` für den Ladezustand.
  - Prüfung: standard · Beide Rezepte nennen die Komponente · manual
- [ ] `AGENTS.md` nennt die Komponente unter „Conventions“ in einem Satz.
  - Prüfung: standard · Satz steht dort; die Tests, die `AGENTS.md` lesen, sind grün · test
- [ ] Der Kommentar nennt den Ausgangswert mit Befehl und Datum: Dateien, die einen Ladezustand ohne die Komponente zeigen.
  - Prüfung: standard · Befehl und Zahl im Kommentar · manual
- [ ] Kein Code unter `src/` ist geändert.
  - Prüfung: standard · `git diff main --stat -- src` ist leer · test

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „Komponenten-Bibliothek des Rahmens“.
