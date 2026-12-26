# agenten-zugriff/68: Fehlt `claude`, hält das den Kern nicht

Geprüft: `189a72c198356eb1fd72cb35b27cc098d1ee5a85` (`pr-369/agenten-zugriff-68`), 26. Dezember 2026. **Urteil: frei.** M2-18 ist damit behoben, sobald es in `stand-m2` steht.

- **Gelesen** gegen die Tabelle und jedes Kriterium: `held.ts`, `unclear-sessions.ts`, `claude-search.ts`, `account-gaps.ts`, `activity.ts`, `aggregate-sessions.ts`, `account-sessions.ts`, die Suche je System, Tür, `minimap stop` und die Texte. Zeilen 1 bis 6, Rangfolge, Ausnahme ohne bekannte Session (E294) und Urteil je Konto stimmen. „Fehlt“ kommt nur aus einer neuen Suche; jeder Zweifel und jedes gewählte Programm halten.
- **Läufe:** alle Typprüfungen, Regeltests, `quality:static` und `quality:change` grün. Unit-Tests 3415 grün, 7 rot, alle auf dieser Maschine vorher bekannt (Git 2.43, kein `ssh-keygen`). E2E Kern und Sessions ohne Fenster: 30 von 30 grün, darunter beide neuen Fälle mit fehlendem `claude`.
- **CRAP:** vier Funktionen lagen geschätzt über der Schwelle. Mit Coverage gemessen, bleibt in `src/main/quit` und `aggregate-sessions.ts` keine darüber.
- **Echte Shell:** unter Linux mit bash 5 von 5 grün, ohne die Rechte von root, also auch der nicht einsehbare Ordner.
- **Offen bis zum Schnitt M2:** Kriterium 3 verlangt dieselben fünf Fälle mit zsh unter macOS. Der Test steht, lief hier aber nicht; das belegt erst der Plattform-Job. Ebenso stehen Windows und die Prüfungen von Hand aus.
- M2-17 (P2, neu ergänztes Konto, das nie antwortet) besteht unverändert.
