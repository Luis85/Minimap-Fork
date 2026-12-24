# 86: Einzweck-Plätze des Fensters: `studioFrame` als Fähigkeit, `openQuestion` als Operation `inbox.question.show`

**What to build:** Die zwei Einzweck-Plätze des Fensters verschwinden aus `PluginSlots`: `studioFrame` wird eine Fähigkeit des Fensters, `openQuestion` die Operation `inbox.question.show` (E139).

**Type:** task

**Blocked by:** 56, workflow-board/68, agenten-zugriff/43

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 97, 139, 147, 166

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste. Erklärt in `src/renderer/src/frame/plugin-slots.ts`; Abschnitt 4 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Die Plätze `studioOffer`, `studioProposals`, `nativeChat` und `terminalSession` sind derselbe Fall und gehören zu Ticket 62 von Pull Request #357. Den Platz des Hauptprozesses baut 87.

**Wartet auf:** Pull Request #357, Ticket 13 (E147)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `studioFrame` ist eine Fähigkeit des Fensters mit der Regel „einer“; ist `design-studio` aus, bietet sie niemand an, und der Rahmen bleibt leer.
  - Prüfung: standard · Komponententest mit dem Schalter der Erweiterung · manual
- [ ] `inbox.question.show` zeigt eine Frage der Inbox im Fenster (Wirkung `navigate`, Stufe nach E121); ohne Fenster antwortet sie `no-window`, bei abgeschalteter Inbox mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Fall · manual
- [ ] `PluginSlots` nennt `studioFrame` und `openQuestion` nicht mehr; die Tabelle Behälter × Herkunft aus erweiterungen/38 ist nachgeführt.
  - Prüfung: standard · Typecheck; Tabelle im Diff · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual
- [ ] Eine Tabelle im Ticket oder in `docs/erweiterungs-api.md` nennt je Behälter der Oberfläche und je Herkunft (Kern, Nutzer), wer dort beitragen darf, über alle Plätze und `CAPABILITY_NAMES` (aus erweiterungen/38, E166).
  - Prüfung: review · Tabelle; Abgleich mit `CAPABILITY_NAMES` · manual

## Comments
