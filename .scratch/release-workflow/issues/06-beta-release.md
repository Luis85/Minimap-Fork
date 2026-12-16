# 06: Beta-Release

**What to build:** `pakete.yml` bekommt die Art „Beta-Release“: Nach grünen `checks.yml` und `electron-e2e.yml` am Commit baut sie die drei Pakete mit Version `<package.json>-beta.<Lauf>` und legt einen GitHub-Release-Entwurf als Pre-release mit Paketen, Prüfsummen und Herkunftsbescheinigung an.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Bezug: [Spezifikation](../spec.md) Entscheidungen 19 bis 25, dazu 14, 16 und 18; [02](02-test-build-fuer-drei-plattformen.md) (Bau-Jobs), [04](04-release-entwurf.md) (volle Releases später).

## Abnahmekriterien

- [ ] Beim Start von `pakete.yml` gibt es die Art `Beta-Release` neben `Test-Build`. Der Workflow bricht ab, wenn der Commit nicht in `main` liegt.
- [ ] Bei `Beta-Release` laufen vorher `checks.yml` und `electron-e2e.yml` (alle drei Systeme) am selben Commit über `workflow_call`; die Bau-Jobs starten erst, wenn beide grün sind. `Test-Build` überspringt das wie bisher.
- [ ] Die Version ist `<package.json>-beta.<Lauf>`, berechnet von getestetem Code (`ci-version.mjs`); `Test-Build` behält `-ci.<Lauf>`.
- [ ] Dateinamen mit Hash wie im Test-Build; `SHA256SUMS.txt` und Herkunftsbescheinigung (`actions/attest-build-provenance`) über alle Pakete.
- [ ] Ein letzter Job legt nur nach allen drei grünen Plattformen einen **Entwurf** an: Tag `v<Version>` am Commit (entsteht beim Veröffentlichen), Titel „Minimap <Basis> Beta <Lauf> (<Hash>)“, als Pre-release markiert, alle Dateien angehängt. Gibt es den Tag schon, bricht er ab.
- [ ] Der Text des Entwurfs ist englisch und fest: Version, Commit, unsigniert mit Hinweisen zu SmartScreen und Gatekeeper (inklusive `xattr`), Prüfen von Prüfsummen und Herkunft, Hinweis, einen früheren Test-Build vorher zu deinstallieren.
- [ ] Nur dieser letzte Job hat `contents: write`, `attestations: write` und `id-token: write`; alle anderen lesen nur. Actions von Fremden auf Commit-SHA festgelegt.
- [ ] Die Schritte für eine Beta stehen in `docs/howto/` (Workflow starten, Entwurf prüfen, veröffentlichen).
- [ ] Nach dem Merge: eine erste Beta wird als Entwurf angelegt und geprüft (von Hand, Ergebnis unter `## Comments`).

## Comments

- 2026-12-16, angelegt aus Runde 2 des Grillings (R1 bis R5).
