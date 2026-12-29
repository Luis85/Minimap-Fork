# 20: Ein Lauf ohne Lebenszeichen sagt es als Wort

**What to build:** Kommt von einem laufenden Chat lange nichts, sagt Minimap das ruhig als Wort am Chat, statt den Lauf abzubrechen.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidung E394

**Anforderungen:** A8

Seit E394 darf ein Lauf 24 Stunden arbeiten. Ohne Hinweis ist ein hängender Lauf dann nicht von einem fleißigen zu unterscheiden.

## Abnahmekriterien

- [ ] Meldet ein Lauf zehn Minuten lang kein Ereignis, steht am Chat als Text, seit wann nichts kam. Kommt wieder etwas, verschwindet der Hinweis von selbst.
  - Prüfung: critical · Test mit gestellter Uhr und dem Fake-Anbieter
- [ ] Der Hinweis beendet, pausiert und sperrt nichts. Anhalten bleibt eine Handlung des Nutzers.
  - Prüfung: critical · Test: Lauf arbeitet nach dem Hinweis normal zu Ende
- [ ] Wartet der Lauf auf eine Antwort des Nutzers, gilt das nicht als Stille.
  - Prüfung: standard · Test mit offener Rückfrage
- [ ] Der Wert kommt aus dem Kern, damit Fenster und Handy dasselbe sagen. Vorhandene Bausteine, Texte aus dem Katalog deutsch und englisch, keine Benachrichtigung.
  - Prüfung: review · Diff; Live-Prüfung in beiden Sprachen

## Comments

- 2026-12-28 (Leitung): Die zehn Minuten sind eine Annahme, nicht vom Nutzer entschieden. Die heutigen Ansichten bleiben, solange UX pausiert.
