# 63: Erlaubnisliste berichtigen: zwei tote Einträge von Git fallen, die neun Ports der Interaktionen erscheinen

**What to build:** Die Erlaubnisliste der `core`-Sonderrechte zeigt, was Kern-Erweiterungen wirklich halten: Zwei Einträge ohne lebenden Aufruf fallen, und die Regel sieht auch Schnittstellen, die ein Haupt-Teil aus einer anderen Datei importiert.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 140

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (2 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `terminals`, `sessions`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Die Liste zählt danach zwei Einträge weniger und neun neue. Ohne Blocker: E140 nennt es das erste kleine Ticket, die Erhebung führt es „vorab“.

## Abnahmekriterien

- [ ] `git` hält `terminals` und `sessions` nicht mehr; der Rückfall in `src/main/ipc/plugins/git/routes/git.ts`, den der Zusammenbau nie nimmt, ist entfernt.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` mit zwei Einträgen weniger; Typecheck · manual
- [ ] Die Regel löst auch Schnittstellen auf, die `index.ts` eines Haupt-Teils aus einer anderen Datei importiert. Die neun Ports aus `InteractionPorts` (`src/main/ipc/plugins/interactions/parts.ts`) stehen danach mit Grund in der Liste.
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall: ein importiertes Glied ohne Eintrag scheitert · manual
- [ ] `docs/erweiterungs-api.md` nennt im Absatz zu Ereignis und Eingriff die Freigabe je Lauf (ADR `0040`) statt des Satzes „ein eigenes Recht gibt es nicht“.
  - Prüfung: standard · Absatz im Diff · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
