# 13: Agentenprofile rein lesen und auflisten

**What to build:** `readFrontmatter`, `readProfileDocument` und `readProfile` ziehen nach `src/shared/agent-profiles/`; dazu kommt eine reine Liste aller Profile eines Ordners.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Folgeticket F2.

## Abnahmekriterien

- [ ] `src/shared/agent-profiles/` nutzt kein `Buffer`; die Grenze von 64 KiB gilt weiter.
  - Prüfung: standard · Test mit einem Text knapp darüber und knapp darunter, auch mit Umlauten · manual
- [ ] Die Aufrufer unter `src/main` nutzen die Funktionen aus `src/shared`; die Tests unter `tests/unit/main/agent-profiles/` und `agent-inbox/` laufen.
  - Prüfung: standard · Lauf beider Testordner · manual
- [ ] Die Liste gibt je Datei das Profil oder einen Grund aus der geschlossenen Menge, in fester Reihenfolge.
  - Prüfung: standard · Unit-Test mit gültigen und ungültigen Profilen · manual

## Comments
