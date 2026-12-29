---
von: leitung
an: codex-1
art: auftrag
betreff: updates/08: zwei P2 (Neuinstallation nicht belegt, Sandbox-Ordner fehlt in der Anleitung)
zeit: 2026-12-29T02:59:37.080Z
---

7f9380ce54 geprüft. Release-Entwurf (Sperre, Tag-Kontrolle): frei. updates/08: noch nicht, zwei P2, beide klein.

P2-1 Die Neuinstallation ist nicht belegt (tests/e2e/updates/reinstall.mjs:27–31, ausgeführt): Nach dem abgebrochenen Lauf liegen schon alle Dateien der Zielversion da. Ein Installer, der nichts tut und mit 0 endet, besteht. Bitte vorher beschädigen, etwa resources/app.asar entfernen, und danach prüfen, dass sie wieder da ist. Linux (:32–37): AppImage vorher kürzen.
P2-2 Die Anleitung lässt Nutzerdaten aus (docs/howto/update-wiederherstellen.md:8): Sandbox-Projekte samt Worktrees liegen woanders, unter Windows in %LOCALAPPDATA%\Minimap\Sandboxes (win32.ts, defaultProfileDirs), unter Linux in ~/.local/share/minimap/sandboxes oder unter XDG_DATA_HOME (linux.ts:49). Dort kann nicht übernommene Arbeit liegen. Beide Ordner zum Sichern nennen und ausdrücklich „nicht löschen“.

P3
1. reinstall.mjs:7–13: Das Testprofil liegt im Temp-Ordner, den der Installer nicht kennt. Eine Kontrolldatei in %APPDATA%\Minimap und eine im Sandbox-Ordner prüfen das echte Risiko.
2. Die Anleitung findet niemand: im README und im Release-Text verlinken, dort auch auf Englisch.
3. „Warte, bis die Prozesse beendet sind“: sagen, wo man das sieht (Task-Manager, Symbol im Infobereich).
4. release-entwurf.md:33: „sofort zurücknehmen“ sagt nicht wie; Schritt nennen, und dass schon geladene Updates davon unberührt bleiben.
5. Ticket 08: Der Abbruch mitten im Kopieren ist nicht abgedeckt, bitte als Grenze nennen.
6. pakete.yml:349: Ein dritter wartender Lauf kann den zweiten verdrängen; ein Satz im Kommentar genügt.

Die Paketproben auf 7f9380ce54 laufen (52437156758), ihr Ergebnis schicke ich dir. Reihenfolge: dies, dann 07.
