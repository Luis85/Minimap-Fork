# 510: Der Server läuft im Hintergrund

**What to build:** `minimap serve --background` startet den Server, gibt das Terminal frei und lässt ihn laufen, bis ihn `minimap stop` beendet.

**Type:** task

**Status:** ready-for-agent

Plan: [Server als Engine](../specs/server-als-engine.md) · Entscheidungen 1 bis 3 · Anforderungen A1, A3 · Verwandt: 148, 366

## Befund

- Der Kern hängt heute an den Pipes der CLI, die ihn gestartet hat (`src/shared/agent-api/core-events.ts`). Endet deren Eingabe, endet auch er, sobald ihn nichts mehr hält (`src/main/app/minimap-serve.ts`).
- Ob er bereit ist, sagt auch die lokale Tür; `minimap stop` nutzt sie schon (`src/main/app/minimap-stop.ts`).

## Abnahmekriterien

- [ ] Der Befehl kehrt erst zurück, wenn der Server bereit ist, und nennt dann, wie man ihn bedient und beendet. Scheitert der Start, endet er mit dem Grund, und kein Prozess bleibt übrig.
  - Prüfung: critical · Test mit belegter Tür, fehlendem Programm und Abbruch beim Start · manual
- [ ] Terminal schließen, abmelden der Shell und Strg+C danach beenden den Server nicht. Ohne Arbeit läuft er weiter.
  - Prüfung: critical · Lauf im Pseudo-Terminal unter Linux, macOS und Windows · manual
- [ ] Läuft schon ein Server, startet kein zweiter; der Befehl sagt es und endet mit 0. Das gilt auch bei zwei Starts zugleich und bei laufender App.
  - Prüfung: critical · Test mit zwei gleichzeitigen Starts · manual
- [ ] `minimap stop` beendet ihn nach denselben Regeln wie im Vordergrund und nennt, was ihn hält.
  - Prüfung: critical · Test mit arbeitender Session und offenem Fenster · manual
- [ ] `--remote` gibt frei wie im Vordergrund, nur an einem interaktiven Terminal und nie aus der Session eines Agenten. Die Freigabe bleibt, wenn das Terminal schließt.
  - Prüfung: critical · Test je Fall, auch über eine Pipe · manual
- [ ] Meldet sich der Nutzer ab oder fährt der Rechner herunter, endet er geordnet (E284).
  - Prüfung: standard · Test des Signals je System · manual
- [ ] Mit Anzeige gestartet, öffnet er später ein Fenster, sobald die App startet. Ohne Anzeige nennt der Start der App den Grund.
  - Prüfung: standard · Lauf unter Linux mit und ohne `DISPLAY` · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Vom Nutzer freigegeben.
