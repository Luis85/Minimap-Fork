# 511: Stand, Protokoll und Neustart des Servers

**What to build:** `minimap status`, `minimap logs` und `minimap restart` zeigen und steuern den laufenden Server, gleich wie er gestartet wurde.

**Type:** task

**Blocked by:** 510

**Status:** ready-for-agent

Plan: [Server als Engine](../specs/server-als-engine.md) · Entscheidungen 2 und 3 · Anforderung A4 · Verwandt: 377, 482

Das Protokoll liegt in `main.log`; das Menü liest es schon mit (482). Der Neustart muss Betriebsart, Projekte und Freigabe behalten.

## Abnahmekriterien

- [ ] `status` nennt Version des gebauten Stands, Laufzeit, Betriebsart (App, interaktiv, Hintergrund, Dienst), offene Projekte, Zahl der Clients und was ihn hält. Ohne Server sagt er das mit eigenem Exit-Code.
  - Prüfung: standard · Test je Betriebsart und ohne Server · manual
- [ ] `logs` zeigt die letzten Zeilen, `--follow` läuft mit, auch über den Neubeginn der Datei hinweg. Es geht auch, wenn der Server aus ist.
  - Prüfung: standard · Test mit neuer Datei und ohne Server · manual
- [ ] Weder `status` noch `logs` zeigen Kopplungscodes, Tokens, Prompts oder Antworten.
  - Prüfung: critical · Test mit solchen Werten im Lauf · manual
- [ ] `restart` startet mit derselben Betriebsart, denselben Projekten und derselben Freigabe. Hält ihn Arbeit, nennt er sie und tut nichts. Kommt der neue nicht hoch, steht der Grund da.
  - Prüfung: critical · Test mit arbeitender Session und scheiterndem Start · manual
- [ ] Läuft er als Dienst des Systems, startet ihn `restart` über den Dienst neu, nicht daneben.
  - Prüfung: critical · Test mit der Unit aus 366 · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Vom Nutzer freigegeben.
