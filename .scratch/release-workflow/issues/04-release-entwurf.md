# 04: Release-Entwurf

**What to build:** `pakete.yml` bekommt die Art „Release-Entwurf“: Sie prüft Version und Commit, lässt `checks.yml` und `electron-e2e.yml` laufen, baut wie der Test-Build und legt erst nach dem erfolgreichen Bau für alle erforderlichen Plattformen den GitHub-Release-Entwurf mit Prüfsummen und Herkunftsbescheinigung an. Der Tag entsteht beim Veröffentlichen von Hand.

**Type:** task

**Blocked by:** 02, 03, updates/02

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidungen 10 bis 18; [release/02](../../release/issues/02-pakete-veroeffentlichen.md); [security/05](../../security/issues/05-entscheidung-signieren-vor-veroeffentlichung.md).

## Abnahmekriterien

- [ ] Beim Start werden Commit und Version eingegeben. Der Workflow bricht ab, wenn der Commit nicht in `main` liegt, wenn die Version nicht SemVer ist, wenn sie nicht zu `package.json` und `package-lock.json` am Commit passt oder wenn der Tag `v<Version>` schon existiert.
- [ ] `checks.yml` und `electron-e2e.yml` lassen sich per `workflow_call` aufrufen und laufen am gewählten Commit; erst wenn beide grün sind, starten die Bau-Jobs.
- [ ] Die Bau-Jobs aus 02 bauen mit der eingegebenen Version, mit eingeschaltetem Updater und Update-Feed (`latest*.yml`, Blockmaps aus updates/02), ohne zu veröffentlichen, und prüfen die Pakete wie im Test-Build.
- [ ] Ein letzter Job läuft nur, wenn alle erforderlichen Plattformen gelungen sind. Für das erste Release sind das Windows und Linux. Er rechnet `SHA256SUMS.txt`, erzeugt die Herkunftsbescheinigung (`actions/attest-build-provenance`) und erstellt den Entwurf mit allen Dateien und `--target` auf dem geprüften Commit. Scheitert eine Plattform, entstehen weder Tag noch Entwurf.
- [ ] Tests belegen, dass der letzte Job bei einem vorhandenen Tag oder einem vorhandenen Entwurf für `v<Version>` jeweils vor dem Schreiben abbricht. Bei freier Version entsteht nur der Entwurf. GitHub legt den Tag erst bei der Veröffentlichung an.
- [ ] Vorabversionen sind auf die Kanäle `alpha` und `beta` beschränkt und werden als Pre-release markiert. Das volle Release `0.1.0` trägt „Early Access“ im Titel.
- [ ] Der Text des Entwurfs ist ein fester englischer Text: Version, Hinweise zu SmartScreen und Gatekeeper, Prüfen von Prüfsummen und Herkunft (`gh attestation verify`), Platz für den Inhalt, den man vor dem Veröffentlichen ergänzt.
- [ ] Nur der letzte Job hat `contents: write`, `attestations: write` und `id-token: write`; alle anderen lesen nur. Actions von Fremden sind auf einen Commit-SHA festgelegt.
- [ ] Die Schritte für ein Release (Release-PR mit Version, Workflow starten, Entwurf ergänzen, Tag und Ziel prüfen, veröffentlichen) stehen in `docs/howto/`.
- [ ] Ein Probelauf mit einer Vorabversion legt einen vollständigen Entwurf ohne Tag an. Unter `## Comments` festhalten, ob der Entwurf danach gelöscht oder als erstes Pre-release veröffentlicht wird.

- [ ] Der Paketbau nutzt `--publish never`. Nur der letzte Job lädt die geprüften Dateien hoch. Die Voreinstellung für signierbare Manifeste bleibt erhalten, auch solange noch kein eigener Schlüssel eingerichtet ist.

## Comments

- 2026-12-15, angelegt aus dem Grilling [01](01-grilling-release-workflow.md).

- 2026-12-28, macOS ist im ersten Release nicht dabei (Nutzer). Das Kriterium „nur wenn alle drei Plattformen gelungen sind“ gilt dafür für Windows und Linux; wie sich das im Workflow ausdrückt, klärt der Bau.

- 2026-12-29, Entscheidung 14 geändert (Nutzer). Der Workflow gibt beim Entwurf den geprüften Commit als Ziel an. Erst die Veröffentlichung erzeugt den Tag.
