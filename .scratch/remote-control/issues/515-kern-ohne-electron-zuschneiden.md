# 515: Den Server ohne Electron zuschneiden

**What to build:** Ein Bericht, wie der Server als eigener Prozess ohne Electron läuft und die App sein Client wird, mit Paketen, Reihenfolge und Risiken.

**Type:** research

**Status:** needs-triage

Plan: [Server als Engine](../specs/server-als-engine.md) · Entscheidung 5 · Anforderung A1 · Verwandt: 376 (Weg b), E15 der [Zielarchitektur](../../architecture/specs/zielarchitektur.md)

Der [Spike](../../architecture/research/spikes/kern-unter-node/README.md) zeigt, dass der Kern ohne Fenster unter reinem Node startet. Offen sind dort die Hülle für Node, der Erweiterungs-Host, der Schlüsselbund und der Vertrag des Fensters mit 621 Handlern.

## Abnahmekriterien

- [ ] Der Bericht zählt am aktuellen Stand, welche Aufrufe des Fensters über eine Verbindung gehen können und welche beim Fenster bleiben.
  - Prüfung: standard · Zählung mit Fundstellen · manual
- [ ] Er misst Speicher, Startzeit und die Verzögerung beim Tippen im Terminal mit einem und mit zwei Prozessen.
  - Prüfung: critical · Messung mit genannten Bedingungen · manual
- [ ] Er schlägt Pakete vor, die einzeln nach `main` können, und nennt für jedes den Rückweg.
  - Prüfung: critical · Durchsicht durch den Nutzer · manual
- [ ] Er beantwortet, was bei verschiedenen Versionen von App und Server geschieht und wie beide aktualisiert werden.
  - Prüfung: critical · Durchsicht durch den Nutzer · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
