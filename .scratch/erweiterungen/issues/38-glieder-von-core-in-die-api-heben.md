---
stage: backlog
---
# 38: Glieder von `core` in die API heben

**What to build:** Jedes Glied von `core`, das eine Kern-Erweiterung nach 19, 31, 32 und 36 nutzt, steht mit Grund in einer Tabelle; was Nutzer-Erweiterungen erreichen sollen (Q8), wird ein Teil der API v1, und die Erlaubnisliste `ALLOWED` schrumpft entsprechend. Folgeticket aus dem Review der Pläne vom 18. Dezember 2026 (Entscheidung 1 des Nutzers).

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q1, Q8, Q21, Nachtrag „Entscheidungen nach dem Review der Pläne“), [Architektur](../specs/architektur.md) §3 und §5, Kontextobjekt `{ api, own, closes, used, core }` aus [19](19-kern-erweiterungen-auf-api-v1-und-start-beim-ersten-gebrauch.md), Erlaubnisliste `tests/lint/core-glieder.test.ts` (`ALLOWED`, Kriterium in 19, gepflegt in 31, 32, 36).

Nicht Teil des Laufs der Stufen 8 bis 11 (Stufe 12).

## Entscheidungen

1. `core` bleibt eine benannte Ausnahme von Q8 (Nachtrag der Spec, 2026-12-18): intern (`@internal`), nie im Typenpaket, nur für `origin: 'core'`. Die Erlaubnisliste `ALLOWED` begrenzt, welche Glieder jede Kern-Erweiterung nutzt; ein neues Glied kommt nur mit Eintrag und Begründung dazu.
2. Dieses Ticket macht die Ausnahme klein und sichtbar: Jedes Glied bekommt eine Entscheidung „in die API“ (mit Fassung und Eintrag in `docs/breaking-changes.md`) oder „bleibt Kern“ (mit Grund aus Q21, etwa PTY, Agentenanbieter, rohes Git).

## Abnahmekriterien

- [ ] Eine Tabelle Glied × Erweiterung × Grund nennt jedes Glied aus `ALLOWED` mit den Erweiterungen, die es nutzen, und der Entscheidung „in die API“ oder „bleibt Kern“ samt Grund. Sie steht in `.scratch/erweiterungen/specs/architektur.md` (§3). Prüfweg: jeder Eintrag von `ALLOWED` in `tests/lint/core-glieder.test.ts` steht in der Tabelle (Abgleich von Hand, Ergebnis im Kommentar).
- [ ] Jedes Glied mit „in die API“ ist ein Teil der API v1 für Kern und Nutzer, mit Ergebnissen statt Ausnahmen und Schemas an der Prozessgrenze; die Kern-Erweiterungen nutzen es über `api`, und sein Eintrag fällt aus `ALLOWED`. Prüfweg: `npx vitest run --project lint tests/lint/core-glieder.test.ts` grün mit der kleineren Liste; Unit-Test je neuem Teil der API mit einer Nutzer-Probe aus `fixtures/erweiterungen/`.
- [ ] Q8 im Nachtrag von `spec.md` nennt die verbleibenden Glieder von `core` als benannte Ausnahme mit Verweis auf die Tabelle. Prüfweg: Grep nach `core` im Nachtrag „Entscheidungen nach dem Review der Pläne“.
- [ ] `.scratch/erweiterungen/specs/architektur.md` §5 hat eine Tabelle Behälter × Herkunft: je Behälter und Fähigkeit, ob Kern-Erweiterungen, Nutzer-Erweiterungen oder beide ihn füllen, und auf welchem Weg (Daten, Teil, `userParts`, Manifest). Prüfweg: jeder Schlüssel von `PluginSlots` und jeder Name aus `CAPABILITY_NAMES` steht in der Tabelle.
- [ ] `docs/breaking-changes.md` und `docs/erweiterungs-api.md` nennen jeden neuen Teil der API (Q27). Prüfweg: Grep nach „erweiterungen/38“ in beiden Dateien.
- [ ] `npm run check` und `npm run quality:change` ohne Befund.

## Comments

2026-12-18: Angelegt nach dem Review der Pläne 19 und 22–35 (Entscheidung 1 des Nutzers). Plan folgt, wenn 31 umgesetzt ist und `ALLOWED` seinen Stand hat.
