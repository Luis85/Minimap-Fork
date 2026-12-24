# 11: PRs nach Azure DevOps veröffentlichen und dort mergen

**What to build:** Push, Veröffentlichen als Entwurf und Merge gehen bei Azure DevOps mit denselben Rückfragen und Sperren wie bei GitHub.

**Type:** task

**Blocked by:** 07, 10

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26, 27, 30 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A7, A8, A11, A12

## Abnahmekriterien

- [ ] Push und Veröffentlichen legen wie bei GitHub den Branch und einen Entwurf an, nur im Repository aus `origin`.
  - Prüfung: critical · Fremde Push-Adresse: `forbidden`, kein Schreiben · manual
- [ ] Ein zweiter Versuch nach verlorener Antwort legt keinen zweiten PR an.
  - Prüfung: critical · Test mit Zeitgrenze nach dem Schreiben · manual
- [ ] Ein Merge geht nur mit Freigabe des genannten Commits, bestandenen Checks, ohne Blocker, offene Befunde und Entwurf.
  - Prüfung: critical · Derselbe Test je Sperre für beide Plattformen · manual
- [ ] Der Merge nennt den bestätigten Commit und setzt Umgehen von Policies, Löschen des Branches und Weiterschalten der Work Items auf `false`; automatisch abschließen kommt nie vor.
  - Prüfung: critical · Test prüft den Body vollständig · manual
- [ ] Als gemergt gilt der PR erst, wenn der Dienst `completed` meldet; dauert es länger, steht das da, und ein zweiter Klick mergt nicht noch einmal.
  - Prüfung: critical · Test mit verzögertem Abschluss · manual
- [ ] Ein gekoppelter Azure-PR wird nie ersatzweise lokal gemergt, auch nicht bei abgeschalteter Erweiterung.
  - Prüfung: critical · Kein lokaler Merge je Fall · manual
- [ ] Bewegt sich Head oder Ziel-Branch nach der Freigabe, wird nicht gemergt.
  - Prüfung: critical · Test je Seite · manual
- [ ] Bleibt die Antwort aus, steht das da, und Minimap liest vor dem nächsten Versuch beim Dienst nach, auch nach einem Neustart.
  - Prüfung: critical · Test für Veröffentlichen und Merge · manual
- [ ] Eine Beschreibung über 4000 Zeichen nennt den Grund, bevor der Branch gepusht wird (Entscheidung 33).
  - Prüfung: standard · Kein Push · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.

2026-12-24 · Seit Ticket 06 zeigt die Oberfläche den Merge auch bei Azure-PRs; der Hauptprozess lehnt ihn mit „nicht unterstützt“ ab. Vor einem Release muss er gehen oder dort fehlen.

2026-12-24 · Vom Nutzer zum Bau freigegeben, nach 10. Am Testprojekt gesehen: Eine Pflicht-Policy, die nach dem PR entstand, fehlt in `az repos pr policy list`. Vor dem Merge mit einem neuen PR klären, ob eine Pflicht-Policy sonst immer erscheint.

2026-12-24 · Am Testprojekt mit `az rest` probiert (PR anlegen und abschließen):
- Ein zweiter PR zu denselben Branches scheitert mit `GitPullRequestExistsException`.
- Ein Entwurf (`GitPullRequestDraftCannotCompleteException`, Status 500), ein falscher Commit (`GitPullRequestStaleException`) und eine fehlende Pflicht-Freigabe mit `bypassPolicy: false` (`GitPullRequestUpdateRejectedByPolicyException`) lehnt der Dienst ab.
- Der angenommene Merge antwortet mit `active` und `mergeStatus: queued`; `completed` steht erst beim Nachlesen da. Der Quell-Branch blieb.
- Bei einem Entwurf nennt der Dienst keine Pflicht-Policies, danach schon. Eine leere Liste heißt dort nicht „bestanden“.
