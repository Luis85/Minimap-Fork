# 121: Die App aktualisiert sich, sobald Ruhe ist

**What to build:** Ein Dienst außerhalb der App bringt sie auf den letzten grünen Stand von #372 und startet sie neu, aber erst, wenn nichts läuft.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md) · Entscheidungen 1, 2, 3, 4

**Anforderungen:** A1, A2

## Hinweise zum Bau

- Heute startet ein Einmal-Skript die App (`npm run dev` im Worktree `pr-372-lauf`, Dienst `minimap-dev-neustart`). Es löst sich nach einem Rechnerneustart auf. Der neue Dienst ersetzt es.
- Ob Ruhe ist, weiß nur die App. Vorschlag: Der Dienst merkt das Update vor, die App beendet sich bei Ruhe über den vorhandenen Ablauf (`src/main/app/quit-flow.ts`) ohne Rückfrage, der Dienst übernimmt danach.
- Nach dem Neustart um 13:40 Uhr am 26.12.2026 ging das Projektfenster erst 50 Sekunden später auf, vermutlich von Hand. Ohne Fenster lässt sich ein Projekt vom Handy nicht bedienen.

## Abnahmekriterien

- [ ] Ein neuer grüner Commit auf `origin/feature/idee-bis-backlog` läuft ohne Zutun in der App, sobald Ruhe ist. Ein roter oder ungeprüfter Commit läuft nie.
  - Prüfung: critical · Test mit grünem, rotem und laufendem Prüfstand
- [ ] Solange nach Entscheidung 2 keine Ruhe ist, bleibt die App offen, und es erscheint keine Rückfrage. Nichts wird erzwungen beendet.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Nur ein Fast-Forward dieses Branches wird übernommen. Andere Branches, ein umgeschriebener Verlauf oder lokale Änderungen im Worktree halten das Update an und stehen mit Grund im Protokoll.
  - Prüfung: critical · Test mit einem Probe-Repository
- [ ] Ändert sich `package-lock.json`, bleibt der alte Stand laufen, mit Grund im Protokoll. `node_modules` teilen sich alle Worktrees.
  - Prüfung: critical · Test
- [ ] Nach dem Neustart sind die vorher offenen Projekte wieder offen, Remote Control läuft, und ein gekoppeltes Handy arbeitet im selben Chat weiter, ohne dass jemand am Rechner klickt.
  - Prüfung: critical · E2E, dazu von Hand am iPhone
- [ ] Der Dienst startet die App auch nach einem Absturz und nach der Anmeldung am Rechner.
  - Prüfung: review · von Hand
- [ ] Ein Rezept unter `docs/howto/` nennt Einrichten, Anhalten und Entfernen.
  - Prüfung: standard · Durchsicht

## Comments
