---
stage: backlog
---
# 34: Aufräumen: eine Startfunktion, Gründe im Plan, Reichweite des Typenpakets

**What to build:** Den Rest aus Befund 7 beheben: `startMainPlugins` fällt weg, Architektur §4 nennt die Gründe des Abschaltens, die der Code hat, und das Typenpaket trägt nur Typen der API v1 weiter. Abgespalten aus [23](23-aufraeumen-nach-dem-review.md), Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 7).

**Type:** task

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q15, Q23, Q27), [Architektur](../specs/architektur.md) §4, `docs/breaking-changes.md` §Erweiterungs-API.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. **`startMainPlugins`** (`src/main/ipc/plugins/define.ts:210`) rufen nur Tests: `tests/unit/main/ipc/plugins/define.test.ts`, `probe.test.ts` und `uses.test.ts:6, 49, 60`. Die App startet über `switchMainPlugins` (`src/main/ipc/routes/all.ts:268`). Die Funktion fällt weg; die Tests nutzen den Schalter mit leerem `disabledPlugins`. Kommentare, die sie nennen (`define.ts:88`), zeigen danach auf `switchMainPlugins`.
2. **Gründe des Abschaltens:** Architektur §4 nennt `crashed`, `load-failed`, `needs-dependency`, `untrusted`, `incompatible-version`. Der Code hat `crashed`, `load-failed`, `incompatible-version`, `invalid-manifest`, `reserved-id`, `too-slow` (`src/shared/plugins/failure.ts:9-16`). „braucht X“ ist ein Zustand (`needs` in `src/shared/plugins/order.ts`), „nicht vertraut“ einer der Vertrauensfrage. Der Plan folgt dem Code. (Die Gründe stehen in `src/shared/plugins/failure.ts`, nicht in `src/shared/failure.ts`; das ist der `FailureKind` der Session-Aktionen.)
3. **Typenpaket:** `packages/extension-api/index.d.ts:13-17` importiert aus `../../src/shared/`. Das ist Absicht: `scaffold_extension` schreibt die Pfade auf `./types/shared/` um (`src/main/adapters/extension-tools/vendor.ts:37-38`). Das Problem ist die Reichweite. Die erzeugten Deklarationen (`packages/extension-api/types/shared/`, 29 Dateien) tragen Typen des Kerns weiter, die nicht zur API v1 gehören: `api.d.ts` holt `TicketChange` aus `workflow/model.d.ts` (mit `check-plan` und `evidence`), `contract/client.d.ts` holt `HostInfo` und `Language`. Dazu liegen dort Dateien, die von `index.d.ts` aus nicht erreichbar sind: `session.d.ts`, `commands.d.ts`, `git/*.d.ts` und `setup/model.d.ts` (Grep am 18. Dezember 2026). Die API bekommt eigene, schmale Typen an diesen Stellen, und der Erzeuger (`scripts/lib/extension-api-types.mjs`) schreibt nur, was `index.d.ts` erreicht.
4. Die Zuordnung der Teile nach `id` statt nach Index (drei Listen in gleicher Folge) ist nach [19](19-kern-erweiterungen-auf-api-v1-und-start-beim-ersten-gebrauch.md) gewandert: Mit dem Ende von `parts` entfällt sie dort vielleicht ganz.

## Abnahmekriterien

- [ ] `startMainPlugins` ist entfernt; `define.test.ts`, `probe.test.ts` und `uses.test.ts` laufen über `switchMainPlugins`, ohne geänderte `expect`-Zeile. Prüfweg: Grep nach `startMainPlugins` in `src/`, `tests/` und `docs/howto/` ohne Treffer (die alten Einträge in `docs/breaking-changes.md` bleiben); `git diff -G expect` auf die drei Tests leer.
- [ ] Architektur §4 nennt genau die Gründe aus `FAILURE_REASONS` und trennt sie von den Zuständen „braucht X“ und „nicht vertraut“. Prüfweg: einmaliger Grep nach `needs-dependency` und `untrusted` in `.scratch/erweiterungen/specs/architektur.md` ohne Treffer und nach jedem Wert aus `FAILURE_REASONS` mit Treffer; Ergebnis im Kommentar.
- [ ] Unter `packages/extension-api/types/shared/` stehen nur Deklarationen, die `index.d.ts` erreicht und die die API v1 braucht. `session.d.ts`, `commands.d.ts`, `git/` und `setup/` fehlen; `TicketChange` und `HostInfo` sind schmale Typen der API oder Platzhalter (`unknown`). Prüfweg: `tests/lint/typenpaket.test.ts` bekommt eine Erlaubnisliste der Dateien und scheitert bei jeder weiteren.
- [ ] `docs/breaking-changes.md` nennt die Änderungen am Typenpaket mit Datum und Weg für bestehende Erweiterungen (Q27). Prüfweg: Grep nach „erweiterungen/34“ in `docs/breaking-changes.md`.

## Comments
