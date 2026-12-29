# 395: `minimap serve --check` prüft den Rechner, ohne zu starten

**What to build:** Ein einmaliger Befehl sagt vor dem Start, ob alles da ist, was der Server braucht, und was fehlt.

**Type:** task

**Status:** needs-triage

Verwandt: the-minimap-cli/03 (`--check` für den Autopiloten), 148, 366, 390

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor II und XII

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- Der Server braucht Programme, die er nicht mitbringt: `git`, `claude` und für Pull Requests `gh`. Fehlt eines, zeigt sich das erst an der Funktion, die es benutzt.
- Belegter Port, fehlende Handyseite, unlesbares Zertifikat und ein schon laufender Kern fallen erst beim Start auf.
- Für den Autopiloten ist ein solcher Befehl geplant (the-minimap-cli/03), für den Server nicht.

## Abnahmekriterien

- [ ] `minimap serve --check` nennt je Punkt ein Wort für den Stand: Programme mit Fassung, Anmeldung von `claude` und `gh`, Profil lesbar, Ordner, Adresse, Port, Zertifikat, Handyseite, laufender Kern.
  - Prüfung: standard · Test je Punkt · manual
- [ ] Der Befehl startet keinen Kern, schreibt nichts und geht auch, während der Server läuft.
  - Prüfung: critical · Profil und Prozesse vorher und nachher vergleichen · manual
- [ ] Der Exitcode unterscheidet „kann starten“, „kann mit Einschränkungen starten“ und „kann nicht starten“; `--json` gibt dasselbe als Daten aus.
  - Prüfung: standard · Test je Ausgang · manual
- [ ] Die Ausgabe enthält keine Tokens, Schlüssel oder Kontonamen.
  - Prüfung: critical · Test mit gesetzten Geheimnissen · manual

## Comments
