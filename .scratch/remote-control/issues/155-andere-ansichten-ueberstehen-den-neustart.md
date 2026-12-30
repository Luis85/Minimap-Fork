---
stage: verify
---

# 155: Auch Bericht, Ticket, Inbox und Agent bleiben am Handy offen, wenn die App neu startet

**What to build:** Was für den offenen Chat seit 154 gilt, gilt auch für einen geöffneten Bericht, ein geöffnetes Ticket, eine Unterhaltung der Inbox und einen Agenten: Startet die App am Rechner neu, bleibt die Ansicht stehen und wird danach wieder aktuell.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 154 (dasselbe für den Chat), 131, 306

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Ursache

**Belegt** (Umsetzung, Code gelesen): `use-pages.ts`, `use-inbox-chat.ts` und `use-agent.ts` verlassen ihre Ansicht beim ersten „gibt es nicht“.

**Vermutet:** Ist das Projekt nach einem Neustart noch zu, geschieht dasselbe wie in 154. Nachgestellt ist es nicht.

## Abnahmekriterien

- [x] Zuerst nachgestellt: ein Test, in dem das Projekt erst nach dem ersten Lesen aufgeht, je Ansicht. Tritt der Fehler nirgends auf, endet das Ticket mit diesem Beleg.
  - Prüfung: critical · Test, ohne die Änderung rot
- [x] Bericht, Ticket, Unterhaltung und Agent bleiben in diesem Fall offen und werden ohne Zutun aktuell; ein angefangener Text bleibt.
  - Prüfung: critical · Komponententest je Ansicht
- [x] Ist das Geöffnete wirklich fort, verlässt das Handy die Ansicht wie heute mit Hinweis, wenige Sekunden später.
  - Prüfung: standard · Komponententest je Ansicht
- [x] Die Regel „erst nach einem zweiten Lesen“ steht einmal im Code; der Chat aus 154 nutzt dieselbe Stelle.
  - Prüfung: standard · review

## Comments

- 27.12.2026, Projektleitung: Freigegeben, zusammen mit 306 in einem Push: Beide entscheiden, wann eine offene Ansicht als verloren gilt.
- 27.12.2026, Umsetzung: Auf #372 mit `2739db6ee6`, CI-Lauf 52175858849 grün. Belegt in `Restart.test.ts` für Bericht, Ticket, Unterhaltung, Agent und Pull Request; die Regel steht einmal in `use-sure-gone.ts`.
