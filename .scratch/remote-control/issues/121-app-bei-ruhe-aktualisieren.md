---
stage: verify
---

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

- [x] Ein neuer grüner Commit auf `origin/feature/idee-bis-backlog` läuft ohne Zutun in der App, sobald Ruhe ist. Ein roter oder ungeprüfter Commit läuft nie.
  - Prüfung: critical · Test mit grünem, rotem und laufendem Prüfstand
- [x] Solange nach Entscheidung 2 keine Ruhe ist, bleibt die App offen, und es erscheint keine Rückfrage. Nichts wird erzwungen beendet.
  - Prüfung: critical · Unit-Test je Fall
- [x] Nur ein Fast-Forward dieses Branches wird übernommen. Andere Branches, ein umgeschriebener Verlauf oder lokale Änderungen im Worktree halten das Update an und stehen mit Grund im Protokoll.
  - Prüfung: critical · Test mit einem Probe-Repository
- [x] Ändert sich `package-lock.json`, bleibt der alte Stand laufen, mit Grund im Protokoll. `node_modules` teilen sich alle Worktrees.
  - Prüfung: critical · Test
- [x] Nach dem Neustart sind die vorher offenen Projekte wieder offen, Remote Control läuft, und ein gekoppeltes Handy arbeitet im selben Chat weiter, ohne dass jemand am Rechner klickt.
  - Prüfung: critical · E2E, dazu von Hand am iPhone
- [ ] Der Dienst startet die App auch nach einem Absturz und nach der Anmeldung am Rechner.
  - Prüfung: review · von Hand
- [x] Ein Rezept unter `docs/howto/` nennt Einrichten, Anhalten und Entfernen.
  - Prüfung: standard · Durchsicht

## Comments

**26.12.2026, Umsetzung:** Gebaut, wartet auf die CI.

- Dienst `npm run app:dienst` (`scripts/dev/app-dienst.mjs`, Entscheidungen in `scripts/lib/app-dienst.mjs`), Rezept `docs/howto/app-dienst.md`. Er ist hier nicht eingerichtet; das macht 126.
- Ob Ruhe ist, entscheidet die App (`src/main/quit/calm.ts`), zweimal im Abstand von zehn Sekunden. Was sie nicht lesen kann, zählt als laufend.
- Die Kennungen der Chats am Handy entstanden bisher mit jeder Freigabe neu. Jetzt bleiben sie gleich, sonst hätte das Handy seinen offenen Chat nach dem Neustart verloren.
- Grenze: Ein am Rechner begonnener Chat ohne Zweige, der nicht der Hauptchat ist, geht am Handy nach einem Neustart nicht mit der nächsten Nachricht weiter (Regel aus 55 und 67).
- Örtlich geprüft: Unit-Tests, Typprüfung, ESLint, alle fünf Handy-Journeys, dazu der Dienst in einem Probe-Repository mit Ersatz für `npm` und `gh`. Offen von Hand: Absturz, Anmeldung am Rechner, iPhone.
- 26.12.2026: CI `Entwurf grün` auf `28a6651874` (https://github.com/MichaelKayos/Minimap/actions/runs/51967831018). Offen: Absturz und Anmeldung am Rechner, von Hand mit dem Einrichten in 126.
- 26.12.2026, Umsetzung: Fund der Projektleitung behoben. Der Dienst erkannte eine schon laufende App nicht, weil Electron seine Befehlszeile zu einem Text mit Leerzeichen überschreibt; der Schutz vor einer zweiten App griff deshalb nie. Er liest jetzt beide Formen, geprüft mit Unit-Tests und lesend an der laufenden App. Wirkt ab dem nächsten Start des Dienstes.
