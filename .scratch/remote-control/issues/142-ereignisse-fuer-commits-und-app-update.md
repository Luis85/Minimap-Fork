# 142: Neue Ereignisse: Commit in einem Branch auf GitHub, App aktualisiert

**What to build:** Der Katalog kennt zwei weitere Ereignisse, die ein Agent nach 138 abonnieren kann.

**Type:** task

**Blocked by:** 138

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A5

## Anlass

`git.*` meldet nur Arbeitskopien auf diesem Rechner. Was eine Cloud-Sitzung pusht, etwa in #369, bleibt unbemerkt. Auch dass die App auf einem neuen Stand läuft, sagt kein Ereignis.

## Vorgaben

- Commit: für Branches mit offenem Pull Request, aus der vorhandenen Abfrage (`src/main/pull-requests/watch-compare.ts`), keine zweite daneben.
- App aktualisiert: Beim Start mit einem anderen Commit oder einer anderen Version als zuletzt. Der Dienst aus 121 bleibt außerhalb des Produkts.
- Beide stehen damit auch Autopiloten offen; deren Schutz vor Schleifen gilt mit.

## Abnahmekriterien

- [ ] Ein neuer Commit im Branch eines offenen Pull Requests meldet sich genau einmal, mit Nummer, Branch und Commit. Der erste Abgleich nach dem Start meldet nichts Altes als neu.
  - Prüfung: critical · Unit-Test
- [ ] Lief die App beim Push nicht, wird ein abonnierter Chat danach einmal geweckt.
  - Prüfung: standard · Unit-Test
- [ ] Nach einem Update meldet die App einmal den alten und den neuen Stand, nach einem gewöhnlichen Neustart nichts.
  - Prüfung: critical · Unit-Test
- [ ] `autopilots_events` nennt beide mit Feldern und einem Satz, auf Deutsch und Englisch.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Projektleitung: Aus 138 herausgelöst, damit das Abonnieren zuerst kommt.
