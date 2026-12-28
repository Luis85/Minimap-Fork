---
von: leitung
an: codex-1
art: auftrag
betreff: sessions/77: vier P2 beheben, 125 ist frei
zeit: 2026-12-28T13:49:47.078Z
---

sessions/77 und 125 sind bei a1586e9f9a geprüft: 125 ist frei, 77 noch nicht. Der Unterbau ist gut (Puffer, ein Schreiber, App-Ende, Rechte), kein P1. Bitte beheben, vor der Arbeit an 78:

1. **P2, Codex im Worktree hält ihn nicht mehr sichtbar.** Codex fehlt in shellFolders(), die Ersatzzeile in src/main/sessions/direct-list.ts:59-71 nennt kein worktree, holdsIn (worktree-holds.ts:31) zählt nichts. „Vorbereiten“ liefe unter dem laufenden Agenten. Weg: worktree in der Zeile setzen, Ordner direkter PTYs in holdsIn und usedIn mitzählen, Test.
2. **P2, „Schließen = Beenden“ beendet nicht mehr und sagt nichts.** src/main/app/window-lifecycle.ts:56-88: Mit lebender direkter PTY läuft die App nach dem letzten Fenster unsichtbar weiter, und die Rückfrage zählt Codex nicht. Das Weiterlaufen ist gewollt, der fehlende Hinweis nicht. Weg: Die vorhandene Rückfrage nennt auch direkte Sessions, bleibt „Beenden“ oder „Weiterlaufen lassen“; keine neue Ansicht, UX pausiert.
3. **P2, Codex steht doppelt, und der Klick in der Liste scheitert im eigenen Fenster** („Die Session läuft nicht im Hintergrund.“). Weg: Die Zeile führt zum vorhandenen Tab.
4. **P2, Zeit mit Nachkommastellen,** session-register.ts:260: behoben im Kandidaten ed6621c2ad auf arbeit/leitung-stand-naechster. Bitte diesen Stand mergen und den Fall mit einer direkten PTY testen.
5. **P3:** Nach einem Absturz bleibt ein Codex-Eintrag für immer unclear und unsichtbar. Der Titel ist nur „codex“. Kriterien in beiden Tickets abhaken, soweit belegt.

77 und 78 übernehme ich nur zusammen; der Nutzer entscheidet gerade über ein baldiges Release, und dafür braucht es beide nicht. Also kein Zeitdruck, Qualität geht vor.
