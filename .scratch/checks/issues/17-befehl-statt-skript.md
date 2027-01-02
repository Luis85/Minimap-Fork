---
stage: verify
---

# 17: Ein Befehl statt eines Skripts

**What to build:** Ein Check kann direkt einen Befehl für die Kommandozeile ausführen, etwa `command: npm run lint`. Eine eigene Skriptdatei ist dafür nicht nötig.

Plan: [Lokale Checks](../spec.md), E10

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

## Hinweise

- Übersetzt wird in die Aktion `command`, die die Workflow Runtime schon hat. Keine neue Schrittart (E4).
- Der Befehl ist eine Zeile und läuft in der Shell des Rechners, im geprüften Ordner.
- Der Befehl steht in der YAML-Datei und gehört damit zur Freigabe. Was er selbst aufruft, etwa der Eintrag in `package.json`, gehört nicht dazu, wie bei Skripten.
- Fehlt das Programm, meldet das die Shell mit ihrem Exit-Code. Der Check ist dann durchgefallen, und die Ausgabe nennt den Grund.

## Abnahmekriterien

- [x] Ein Check mit `command` läuft ohne Skriptdatei. Exit-Code 0 heißt bestanden, jeder andere durchgefallen; Ausgabe und Zeitgrenze gelten wie beim Skript.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts` (echte Shell), `tests/unit/shared/checks/workflows.test.ts`
- [x] Ein geänderter Befehl braucht eine neue Freigabe, auch in jeder Gruppe, die den Check enthält.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`
- [x] Genau eines von `run`, `command`, `checks` und `confirm` steht in der Datei. Ein leerer oder mehrzeiliger Befehl wird mit Feld und Grund gemeldet.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/checks/definitions.test.ts`
- [x] Agenten legen solche Checks mit `checks.save` an und lesen den Befehl mit `checks.list`.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E10) und gebaut.
