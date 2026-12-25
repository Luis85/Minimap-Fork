# 63: Erlaubnisliste berichtigen: zwei tote Einträge von Git fallen, die Ports der Interaktionen erscheinen, neu gezählt gegen `main`

**What to build:** Die Erlaubnisliste der `core`-Sonderrechte zeigt, was Kern-Erweiterungen wirklich halten: Zwei Einträge ohne lebenden Aufruf fallen, und die Regel sieht auch Schnittstellen, die ein Haupt-Teil aus einer anderen Datei importiert.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 140, 209

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (2 von 122 in `tests/lint/core-glieder-erlaubt.ts`, Stand dieses Branches): `git`: `terminals`, `sessions`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Vor dem Bau wird gegen `main` neu gezählt; ein Eintrag ohne Ziel hält das Ticket an (E209). Die Liste zählt danach zwei Einträge weniger und die Ports der Interaktionen mehr (neun auf diesem Branch, sieben nach Pull Request #351). Die Einordnung zählt beide Stände: 122 Einträge auf diesem Branch, 123 nach #351. Ohne Blocker: E140 nennt es das erste kleine Ticket, die Erhebung führt es „vorab“.

## Abnahmekriterien

- [ ] `git` hält `terminals` und `sessions` nicht mehr; der Rückfall in `src/main/ipc/plugins/git/routes/git.ts`, den der Zusammenbau nie nimmt, ist entfernt.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` mit zwei Einträgen weniger; Typecheck · manual
- [ ] Die Regel löst auch Schnittstellen auf, die `index.ts` eines Haupt-Teils aus einer anderen Datei importiert. Die Ports aus `InteractionPorts` (`src/main/ipc/plugins/interactions/parts.ts`; neun auf diesem Branch, sieben nach Pull Request #351) stehen danach mit Grund in der Liste.
  - Prüfung: standard · Regeltest mit gutem und schlechtem Fall: ein importiertes Glied ohne Eintrag scheitert · manual
- [ ] `docs/erweiterungs-api.md` nennt im Absatz zu Ereignis und Eingriff die Freigabe je Lauf (ADR `0040`) statt des Satzes „ein eigenes Recht gibt es nicht“.
  - Prüfung: standard · Absatz im Diff · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · betroffene E2E-Journeys · manual
- [ ] Die Liste ist gegen `main` neu gezählt, bevor ein anderes Ticket des Schritts 10 startet: Die Tabelle der Einordnung nennt je Eintrag ein Ziel, und ihre Zahlen je Ziel und je Erweiterung stimmen mit der Liste überein. Ein Eintrag ohne Ziel (etwa `machine` von `pull-requests` aus Pull Request #333) steht unter `## Comments` und hält das Ticket an, das seine Erweiterung umstellt (E209).
  - Prüfung: review · Zählung je Erweiterung und je Ziel im Ticket; Abgleich mit `tests/lint/core-glieder-erlaubt.ts` auf `main` · manual

## Comments
