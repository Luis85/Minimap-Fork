# 513: Eine klare Schnittstelle für Entwickler und Agenten

**What to build:** Alle Befehle des Servers sprechen dieselbe Sprache: gleiche Hilfe, gleiche Gründe und Exit-Codes, `--json` für Maschinen und eine Anleitung.

**Type:** task

**Blocked by:** 510, 511, 512

**Status:** ready-for-agent

Plan: [Server als Engine](../specs/server-als-engine.md) · Anforderung A4

Die Operationen des Katalogs haben das schon (`src/shared/agent-api/cli-face.ts`). Die eigenen Befehle (`serve`, `stop`, `token`) lesen ihre Angaben jeder für sich und kennen kein gemeinsames `--json`.

## Abnahmekriterien

- [ ] `status`, `logs`, `stop`, `restart` und `serve --background` geben mit `--json` dieselbe Hülle aus wie die Operationen, mit `apiVersion`, `ok` und einem Grund aus einer geschlossenen Menge.
  - Prüfung: critical · Vertragstest je Befehl · manual
- [ ] Meldungen für Menschen gehen dann nach stderr, stdout enthält nur JSON.
  - Prüfung: standard · Test je Befehl · manual
- [ ] `minimap --help` ordnet die Befehle nach Server, Terminals und Projekt; jeder hat eine eigene Hilfe mit Beispiel. Ein Tippfehler schlägt den nächsten Befehl vor.
  - Prüfung: standard · Test der Ausgabe, deutsch und englisch · manual
- [ ] Ein Agent kann den Stand lesen, aber den Server weder starten, stoppen noch neu starten. Er bekommt einen Grund, der sagt, was der Mensch tun muss.
  - Prüfung: critical · Test mit dem Token einer Session · manual
- [ ] Eine Anleitung unter `docs/howto/` zeigt Start, Betriebsarten, Verbindungswege und Fehlergründe. Aus dem Quellstand gehen dieselben Befehle, auch mit dem eigenen Profil von `--probe`.
  - Prüfung: standard · Jedes Beispiel einmal ausgeführt · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Vom Nutzer freigegeben.
