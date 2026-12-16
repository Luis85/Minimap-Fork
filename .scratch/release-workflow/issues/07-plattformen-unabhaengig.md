# 07: Plattformen unabhängig

**What to build:** Bei der Art „Beta-Release“ wartet jedes Paket nur auf die systemübergreifenden Prüfungen und die seines eigenen Systems. Der Entwurf entsteht mit allen gelungenen Paketen und nennt die fehlenden; ein Neustart der gescheiterten Jobs liefert sie in denselben Entwurf nach.

**Type:** task

**Status:** ready-for-agent

Bezug: [Spezifikation](../spec.md) Entscheidungen 26 bis 28 (ersetzen 14 für Betas); [06](06-beta-release.md); `.github/workflows/pakete.yml`, `checks.yml`, `electron-e2e.yml`, `electron-e2e-plattform.yml`, `scripts/lib/release-notes.mjs`.

## Abnahmekriterien

- [ ] Die systemübergreifenden Prüfungen laufen einmal und sind Voraussetzung aller drei Paket-Jobs.
- [ ] Der Windows-Paket-Job wartet zusätzlich nur auf „Plattform (windows)“ und den E2E-Strang Windows, macOS und Linux entsprechend; ein Test prüft die `needs` und `if` je Paket-Job.
- [ ] `Test-Build` baut weiter ohne Prüfungen.
- [ ] Sammeln und Entwurf laufen, sobald mindestens ein Paket gelungen ist; `SHA256SUMS.txt` und Herkunftsbescheinigung über die vorhandenen Pakete.
- [ ] Der Text nennt fehlende Systeme; mit allen drei Paketen nennt er keine.
- [ ] Erneuter Lauf des Entwurf-Jobs mit derselben Version ergänzt den bestehenden Entwurf (Pakete, Prüfsummen, Text); veröffentlichtes Release oder fremder Entwurf: Abbruch.
- [ ] `docs/howto/beta-release.md` beschreibt Teil-Entwurf und Nachliefern.
- [ ] Nach dem Merge: ein Beta-Lauf auf `main` belegt das Verhalten (Ergebnis unter `## Comments`).

## Comments

- 2026-12-16, angelegt aus Runde 3: Der erste Beta-Lauf (49782938888) scheiterte nur daran, dass der macOS-E2E-Testbuild keinen Runner bekam.
