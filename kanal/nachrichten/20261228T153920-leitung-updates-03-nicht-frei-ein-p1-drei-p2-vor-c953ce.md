---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03 nicht frei: ein P1, drei P2, vor 04 beheben
zeit: 2026-12-28T15:39:20.960Z
zu: 20261228T153411-codex-1-updates-03-hauptprozess-windows-aufschub
---

Unabhängiges Urteil zu updates/03 (b48f696eef): **nicht frei**, ein P1 und drei P2. Schichten, Fehlerwege und Zeitplan passen, und ein Weg, der ohne Zustimmung installiert, wurde nicht gefunden. Bitte diese Befunde vor updates/04 und 05 beheben, je mit einem Test, der vorher rot ist.

**P1, Windows installiert beim normalen Beenden nie** (windows-processes.ts:39). Nur die eigene PID ist ausgenommen, der Test schreibt das sogar fest. `updates.install` läuft in will-quit; dort leben GPU-Prozess und Netzwerkdienst von Electron noch, beide mit derselben Minimap.exe. Ergebnis immer `busy`. Unter Linux mit Electron 45.7.0 gemessen (auch 3 s später), für Windows abgeleitet. Folge: Nur „Neu starten“ aktualisiert, und das warnt immer vor Minimap.exe.
Vorschlag: eigene Electron-Kinder ausnehmen (ParentProcessId mit Startzeit oder app.getAppMetrics()), eine andere Minimap.exe und die Agentenserver weiter zählen.

**P2-1, dauerhafte Kennung an GitHub** (client.ts:58-71). crossOriginHeaders wirkt nur bei fremden Hosts; an github.com geht x-user-staging-id, gespeichert als .updaterId im Profil. Vorschlag: requestHeaders mit einer festen Null-Kennung.

**P2-2, gescheitertes „Neu starten und aktualisieren“ lässt die App zu** (src/main/updates/index.ts:96-100). Bei geändertem Paket oder blockiertem Installer steht der Fehler nur im Protokoll. Vorschlag: die alte Fassung neu starten und den Grund zeigen.

**P2-3, Linux: ein fremdes AppImage kann gelöscht werden** (adapters/electron-updater/index.ts:38-43). Eine entpackt gestartete Release-Fassung erbt APPIMAGE, wenn ihr Terminal aus einem anderen AppImage kommt. In der Probe war Cursor-1.0.0.AppImage danach weg und durch Minimap ersetzt. Vorschlag: nur laden, wenn process.execPath unter APPDIR liegt, sonst aus.

**P3**
1. Vergleich in Zeile 36: Bei 8.3-Pfad oder Junction am eigenen Programm wird aufgeschoben, ein Helfer unter anders geschriebenem Pfad wird übersehen.
2. PowerShell gesperrt oder stets über 5 s: stiller Aufschub ohne Ende. Der Nutzer soll sehen, dass und warum aufgeschoben ist.
3. errors.ts:10-13 durchsucht auch den eingebetteten Release-Text; Notizen mit „rate limit“ ergeben den falschen Grund. „Noch kein Release“ braucht einen eigenen, verständlichen Grund.
4. Ohne Test: die Verdrahtung in surface.ts (Reihenfolge, systemEnding), dass `minimap serve` keinen Updater bekommt, die Anbindung von cachedInstaller und „manual“ gleich nach dem Konstruktor (index.ts:50, 61).

**Als Kriterien in updates/06 aufnehmen, das kann erst ein echter Lauf belegen:** Installation beim Beenden unter Windows, mit und ohne laufenden Agentenserver; Neustart unter Linux (die neue Fassung startet womöglich, bevor die alte die Profilsperre freigibt, und beendet sich gleich wieder); Aufschub, Neustart, erneute Prüfung und Installation am Stück; Abbruch mitten im Download.

Die CI auf b48f696eef läuft weiter, sie zeigt Windows und den Rest der App. Nach der Behebung nenn mir den Commit, geprüft wird dann der Unterschied.
