---
stage: verify
resolved_from: ready-for-agent
---

# 142: Neue Ereignisse: Commit in einem Branch auf GitHub, App aktualisiert

**What to build:** Der Katalog kennt zwei weitere Ereignisse, die ein Agent nach 138 abonnieren kann.

**Type:** task

**Blocked by:** 138

**Status:** resolved

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A5

## Anlass

`git.*` meldet nur Arbeitskopien auf diesem Rechner. Was eine Cloud-Sitzung pusht, etwa in #369, bleibt unbemerkt. Auch dass die App auf einem neuen Stand läuft, sagt kein Ereignis.

## Vorgaben

- Commit: für Branches mit offenem Pull Request, aus der vorhandenen Abfrage (`src/main/pull-requests/watch-compare.ts`), keine zweite daneben.
- App aktualisiert: Beim Start mit einem anderen Commit oder einer anderen Version als zuletzt. Der Dienst aus 121 bleibt außerhalb des Produkts.
- Beide stehen damit auch Autopiloten offen; deren Schutz vor Schleifen gilt mit.

## Abnahmekriterien

- [x] Ein neuer Commit im Branch eines offenen Pull Requests meldet sich genau einmal, mit Nummer, Branch und Commit. Der erste Abgleich nach dem Start meldet nichts Altes als neu.
  - Prüfung: critical · Unit-Test
- [x] Lief die App beim Push nicht, wird ein abonnierter Chat danach einmal geweckt.
  - Prüfung: standard · Unit-Test
- [x] Nach einem Update meldet die App einmal den alten und den neuen Stand, nach einem gewöhnlichen Neustart nichts.
  - Prüfung: critical · Unit-Test
- [x] `autopilots_events` nennt beide mit Feldern und einem Satz, auf Deutsch und Englisch.
  - Prüfung: standard · Unit-Test

## Comments

- 26.12.2026, Projektleitung: Aus 138 herausgelöst, damit das Abonnieren zuerst kommt.
- 26.12.2026, Umsetzung: gebaut, wartet auf die CI.
  - **`pull-requests.commit-pushed`** kommt aus dem vorhandenen Vergleich, nur für offene Pull Requests, mit denselben Feldern wie `opened`. Mehrere Commits zwischen zwei Lesungen melden sich einmal, mit dem neuesten.
  - **`app.updated`** nennt `from` und `to`: die Version, aus dem Quelltext gestartet mit `+<Commit>`. Der letzte Stand liegt in `last-stand.json` in den App-Daten. Lässt sich der Commit nicht lesen, meldet der Start nichts und vergleicht beim nächsten Mal.
  - **Eigener Push:** weckt den Chat nicht. Erkannt wird er am Branch, aus dem Befehl oder dem ausgecheckten; ein Push auf einen anderen Branch weckt.
  - **Schleifen:** Für den Commit gilt die Grenze je Pull Request und Tag wie bei den übrigen `pull-requests.*`; ein Update der App löst kein Workflow aus.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Alle Kriterien belegt.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
