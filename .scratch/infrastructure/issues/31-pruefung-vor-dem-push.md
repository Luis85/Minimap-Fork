---
stage: build
---

# 31: Eine Prüfung vor dem Push

**What to build:** `npm run check:push` prüft vor dem Push, was sonst erst die CI meldet: Format, oxlint, ESLint für geänderte Dateien, toter Code, feste Texte, das Einstiegsbudget und die erzeugten Typen des Erweiterungspakets.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Fünf von acht roten CI-Läufen kamen aus solchen Prüfungen. Kurz vor dem Merge kamen noch zwei dazu: das Budget und veraltete Typen in `packages/extension-api/types/`. `check:fast` deckt davon nur Typen und oxlint ab.

## Abnahmekriterien

- [ ] Je ein absichtlicher Verstoß (Format, oxlint, `max-lines`, unbenutzter Typ, fester Text) macht `check:push` rot
  - Prüfung: standard · jeder Verstoß einzeln gemeldet · manual
- [ ] Das Einstiegsbudget wird geprüft, wenn sich etwas unter `src/renderer` oder `src/shared` geändert hat
  - Prüfung: standard · mit und ohne solche Änderung · manual
- [ ] Ein geänderter Typ, den die Erweiterungs-API erreicht, ohne neu erzeugte Dateien macht `check:push` rot und nennt den Befehl zum Erzeugen
  - Prüfung: standard · Änderung an `src/shared/brands.ts` · manual
- [ ] Die Laufzeit auf einem Entwicklungsrechner steht im Ticket
  - Prüfung: standard · gemessen, erster und zweiter Lauf · manual
- [ ] `AGENTS.md` grenzt `check:push` von `check:fast` und `quality:change` ab
  - Prüfung: review · keine doppelte Regel · manual

## Comments
