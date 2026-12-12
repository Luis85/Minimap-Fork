---
stage: build
---

# 34: Agentenverzeichnis und Vorlagen

**What to build:** V2.0 · Alle sieben Vorlagen, Sortierung, Rechte, Anbieter und Verfügbarkeit im Verzeichnis prüfen.

**Type:** task

**Blocked by:** 29, 33

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q74,85,88,89,93,94,97,145,153,154,156 · [V2-34](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [ ] Alle sieben Vorlagen, Sortierung, Rechte, Anbieter und Verfügbarkeit im Verzeichnis prüfen.
- [ ] Externes Postfach ohne native Ausführung anlegen. Neue Rechte erst nach lokaler Freigabe anwenden.

## Comments

- 12.12.2026 · 7c2094917, 039c75791, 4b68a2184, cd217dcc7, f2a876d0a · Windows-Prüfung vor Welle 8. Vorlagen, Verzeichnis, Berechtigungsprüfung und Vorschau integriert. 36 gezielte Tests bestanden. TS2322/TS2345 im Vorschauvertrag und TS7053 bei Verfügbarkeiten korrigiert, vue-tsc im Nachlauf erfolgreich.
