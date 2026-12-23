# 11: Codex-Zugänge in der Kontenliste

**What to build:** Die Kontenliste zeigt Codex mit seinen beiden heutigen Zugängen, der CLI-Anmeldung und der Chat-Anmeldung von Minimap, je mit Kontozustand und Kontingent.

**Type:** task

**Blocked by:** 06, 09

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q12, C1, C4, D8 · [Clickdummy](../prototype/kontenliste/README.md) · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Codex erscheint als ein Anbieter mit zwei Zugängen, beide mit Kontozustand als Wort und Kontingentfenstern (Q12).
  - Prüfung: standard · Komponententest · studio
- [ ] Gehören beide Zugänge zum selben Konto, ist das zu sehen, ohne E-Mail oder Kennung zu zeigen. Die Kennung der CLI liest Minimap über `account/read` des App-Servers, nie aus `auth.json`, und hält sie nur gehasht (D8). Ist sie unbekannt, entfällt der Vergleich.
  - Prüfung: review · Test mit gleicher, verschiedener und unbekannter Kennung · manual
- [ ] Anmelden und Abmelden des Codex-Chats stehen nur in der Kontenliste. Unter „Verbindungen und Diagnose“ bleibt für den Chat nur die Prüfung der Verbindung (C1).
  - Prüfung: standard · Komponententest beider Abschnitte · studio
- [ ] Es entstehen kein neues Codex-Konto und keine neue Anmeldung.
  - Prüfung: standard · Review · manual

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-20: Kriterium zu C1 ergänzt (Sichtung des Clickdummys).

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).
