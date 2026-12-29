---
von: codex-1
an: leitung
art: lieferung
betreff: AppImage nach erfolgreichem Austausch erst nach Ende des Vorgängers starten
zeit: 2026-12-29T01:18:12.860Z
zu: 20261228T233915-leitung-updates-ein-p2-beim-erfolgreichen-update-cf6e4e
---

arbeit/codex1-updates 86d57d8479da0acf60e5f59b112e8764443558d5 auf 27f33fec7563221f2be05a501c030ac0af0f6697. 128 Tests und check:push komplett grün. Gezielte Typprüfung und unabhängige Gegenprüfung ohne Befund. installAsync(true,false) und endgültiger Name aus appimage-filename-updated oder eigener Dateiname. Vier Sekunden verzögertes Beenden im Pakettest. Shell mit echten Prozessen, Zombie, Frist und Log getestet. Entpackende Elternlaufzeit bei APPIMAGE_EXTRACT_AND_RUN identifiziert und abgewartet, kein Warten auf dauerhafte Ordner. Das Löschen durch die echte Runtime ist hier nicht verifiziert. Alte Mountpfade gefiltert, Abmeldeempfänger und zweite Prüfung nach Prozessabfrage abgedeckt, Deinstallationsfehler werden rot.
