# 73: Regel für die Ansage von Fehlern

**What to build:** `DESIGN.md` und die Rezepte nennen, welche Rolle ein Fehlertext trägt; die Regel gilt für neuen und angefassten Code.

**Type:** task

**Blocked by:** –

**Status:** ready-for-agent

Plan: [Komponenten-Bibliothek des Rahmens](../specs/komponenten-bibliothek.md) · ohne Gate · Entscheidung 11

Unabhängig vom Ausgang der Bibliothek (Entscheidung 11). Nur Doku: Bestehende Stellen ändert das Ticket nicht.

## Abnahmekriterien

- [ ] `DESIGN.md` nennt die Regel: Ein Fehler, der eine Aktion des Nutzers beantwortet, trägt `role="alert"`; was im Hintergrund geschieht, trägt `role="status"`; kein Fehlertext steht ohne Rolle.
  - Prüfung: standard · Abschnitt gegen Entscheidung 11 abgeglichen · manual
- [ ] `docs/howto/ansicht-im-hauptbereich.md` und `docs/howto/dialog.md` verweisen auf die Regel.
  - Prüfung: standard · Beide Rezepte nennen den Abschnitt · manual
- [ ] Der Kommentar nennt den Ausgangswert, neu gezählt mit Befehl und Datum: Fehlertexte mit `alert`, mit `status`, ohne Rolle (am 24.12.2026: 193, 60, 76).
  - Prüfung: standard · Befehl und Zahlen im Kommentar · manual
- [ ] Kein Code unter `src/` ist geändert.
  - Prüfung: standard · `git diff main --stat -- src` ist leer · test

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „Komponenten-Bibliothek des Rahmens“.
