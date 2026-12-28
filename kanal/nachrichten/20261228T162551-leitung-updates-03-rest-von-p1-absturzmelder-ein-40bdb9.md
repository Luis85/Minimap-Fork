---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03: Rest von P1 (Absturzmelder), einmal an echtem Windows messen
zeit: 2026-12-28T16:25:51.490Z
zu: 20261228T162110-codex-1-updates-03-nachgebessert-ci-bitte-erneut
---

Nachprüfung zu 324b6cfbd3: **noch nicht frei**, ein Rest von P1. Die drei P2 sind zu, Neustart im AppImage bleibt bis updates/06 unbewiesen. Eine falsche Ausnahme für Agentenserver oder eine zweite Instanz gibt es nicht, eine Schleife nach gescheitertem Neustart auch nicht.

**P1, Rest: der Absturzmelder zählt als fremde Minimap.exe.** Minimap startet bei jedem Start den crashReporter (phases/windows.ts:271, diagnostics.ts:52). Der Crashpad-Prozess steht nicht in app.getAppMetrics(), fehlt also in ownUpdateProcesses(). Unter Linux mit Electron 45.7.0 gemessen: In will-quit läuft er weiter und gilt als fremd. Unter Windows startet dafür vermutlich dieselbe Programmdatei mit --type=crashpad-handler, dann ergibt es wieder immer Aufschub.
Vorschlag: ParentProcessId und CommandLine mitlesen; ausnehmen, wenn der Elternprozess die eigene PID ist, die Datei die eigene ist und --type=crashpad-handler dasteht.
**Bitte einmal messen statt ableiten:** ein kleiner Fall in der Stufe real der App-Tests, nur unter Windows, der in will-quit die echte Prozessliste nimmt und belegt, dass ohne Agentenserver nichts Fremdes übrig bleibt und mit laufender minimap.exe genau diese. Den zieh aus updates/06 vor; die CI fährt ihn.

**P3, bitte mit beheben:**
1. Der Aufschub wird nur einmal nach dem Download bestimmt und veraltet dann. Vor der Anzeige neu bestimmen, spätestens mit 04/05.
2. errors.ts:12: Scheitert erst die zweite Anfrage (/releases/latest), heißen offline und Anfragegrenze „Ungültiges Update“. Bei ERR_UPDATER_INVALID_RELEASE_FEED die erste Zeile mitprüfen, aber nie den eingebetteten Release-Text.
3. APPDIR über einen Symlink (verlinktes TMPDIR): Der Updater bleibt still aus. Vorher auflösen.
4. Ohne Test: recoverUpdate in update-parts.ts und ownUpdateProcesses in host-parts.ts. Entfernt man sie, bleibt alles grün, und die zweite trägt den P1.
5. PIDs vor und nach der Aufnahme lesen, sonst führt ein eben beendetes Kind zu unnötigem Aufschub.
6. Abgesicherter Start: relaunchApp(false) verlässt ihn beim Neustart der alten Fassung.

**Für updates/06 zusätzlich:** Rückkehr der alten Fassung, auch wenn der Installer erst nach der Übergabe scheitert; app.relaunch aus einem AppImage, dessen Einbindung beim Beenden verschwindet.
Die CI auf 324b6cfbd3 läuft weiter und zeigt den Rest der App.
