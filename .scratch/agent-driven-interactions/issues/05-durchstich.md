# 05: Rückweg mit echtem Claude nachweisen

**What to build:** Rückweg mit echtem Claude nachweisen und das Ergebnis für Phase 1 (Fundament) nachweisen.

**Type:** task

**Blocked by:** 04

**Status:** needs-triage

Grundlage: [Q77](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Vertrag](../specs/vertrag.md)

## Abnahmekriterien

- [ ] In einer isolierten Testumgebung zeigt ein echter Claude-Aufruf eine Custom-Seite. Variante B erreicht den Agenten und beeinflusst den protokollierten nächsten Schritt.
- [ ] Zwei Test-Sessions mit gleichen Titeln erhalten Antworten in umgekehrter Reihenfolge korrekt. Ein automatisierter Test mit Fake wiederholt den Pfad.
- [ ] Provider-Version, Warteverhalten, Wiederverbindung und Grenzen sind ohne vertrauliche Inhalte dokumentiert. Keine laufende Nutzersession wird berührt.

## Comments
