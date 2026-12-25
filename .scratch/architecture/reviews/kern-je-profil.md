# agenten-zugriff/33: ein Kern je Profil, `minimap stop`, was den Kern hält

Geprüft auf `adb76fed7e6bfb889e906684898ddf9b6be6876d` (Umfang `git diff 5b5ff594e adb76fed7`); `36fe7b30b52bd72df5a5f98406ae55750407e282` ändert nur Typen im E2E. Wächter, Angreifer, Gegenprüfer mit eigenem Testbau. **Hält: ein P0, zwei P1, Kriterien 6 und 9 nicht voll belegt.** Behebung bei der Bau-Sitzung.

**Weg:** STATUS-4, SERVE-3, SERVE-7, KERN33-1 (Typprüfung der E2E; die drei übrigen Fehler behebt M2-TYPEN-1). SERVE-4 nur zum Teil, siehe KERN33-3.

**Prüfungen:** 625 Regeltests grün; `quality:static` und `quality:change` gegen 5b5ff594e ohne sicheren neuen Befund (geschätzter CRAP 31,6 an `quit-flow.ts:244` und `held.ts:45`, die CI misst); E2E „Kern ohne Fenster“ 21 von 21 grün beim Angreifer. App-Start in neun Abständen nach `serve`: immer ein Fenster. Startsperre unter 1 ms. **Nicht geprüft:** Windows, macOS, gebautes Paket, echtes Abmelden, Netzlaufwerk.

**Geändertes Kriterium** zum geschlossenen Terminal: Der neue Wortlaut deckt sich mit E256 und E263.

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| KERN33-2 | P0 | umbau | E263: Ungespeichertes hält den Kern immer | `src/main/windows/leave.ts:83` zählt eine Seite mit `isLoading()` als leer; das ist auch wahr, wenn nur ein Unterrahmen lädt. Zweimal nachgestellt: geänderte Datei neben einer HTML-Vorschau mit Endlosschleife, Fenster im Tray, `minimap stop` antwortet „Kern beendet“, die Änderung ist weg. Mit fertig geladener Vorschau hält er richtig. `askToLeave` (`:55`) hat dieselbe Lücke schon in `main`, nur gelesen | `isLoadingMainFrame()` in `window-connection.ts:53`; offene, ladende Seite als unbekannt werten; E2E |
| KERN33-3 | P1 | umbau | SERVE-4: Der zweite Start nennt den Grund als Wort | Nur mit `--ozone-platform=headless`, den allein `openApp` im Test mitgibt. Ohne ihn bei leerem und totem `DISPLAY` nur „Missing X server“. Zweimal nachgestellt | Türdatei unter Linux synchron lesen, Satz vor dem Öffnen der Anzeige schreiben; E2E ohne den Schalter |
| KERN33-4 | P1 | umbau | Was sich nicht feststellen lässt, hält den Kern | Nach fünf Fehlern von `claude agents --json` ist der Status `undefined`, `held.ts:52` erkennt nur einen Wurf. Session läuft, `stop` beendet den Kern. Zweimal nachgestellt. Kein P0: Sessions aus `claude --bg` laufen weiter | `statusKnown()` fragen; Unit-Fall mit scheiterndem `listAgents` |
| KERN33-5 | P2 | umbau | E263 gilt auf jedem Weg vor jedem Ende | Bricht Electron ein Ende ab, bleibt `ending` in `serve-core.ts` wahr: Erstes Strg+C beendet laufende Arbeit, ohne Terminal kein neuer Versuch, `stop` antwortet ok ohne Wirkung. Mit den echten Modulen nachgestellt; Auslöser selten | Abbruch an `serve-core.ts` melden |
| KERN33-6 | P2 | umbau | „Beenden“ in der App fragt immer | Tray des Kerns ohne Fenster bei laufender Arbeit: `unseenDialogs` hält die Rückfrage zurück, nichts geschieht. Auf Ebene der Module nachgestellt | Dialog durchlassen, solange `canShowWindows()` gilt |
| KERN33-7 | P2, nötig für Kriterium 6 und 9 | umbau | Ein Kriterium zählt mit der Prüfung, die es nennt | `serve` und App zugleich nur einmal, ohne geprüftes Fenster; Programm mit SIGKILL statt geschlossenem Terminal; Ende der Eingabe und SIGHUP nicht über alle Gründe; zweites Signal nie am echten Prozess | Fälle ergänzen |
| KERN33-8 | P2 | umbau | Abweichung 11: geänderte Erwartungen nennen | `quit-flow.if-quiet.test.ts` gelöscht, der Fall „läuft schon eine Rückfrage, bleibt sie die eine“ ins Gegenteil gekehrt; zwei Signale direkt nacheinander beenden jetzt. A25 und E263 tragen es | im Ticket nennen |
| KERN33-9 | P2 | art-director | Der Plan steht im geltenden Stand | A25 (`zielarchitektur.md:93`), Zeile 875 und Zeile 127 ohne E256, E261, E263 | nachtragen |
| KERN33-10 | P2 | umbau | SERVE-4: Der Grund stimmt | Liegen gebliebene Türdatei mit `windows: none` und toter Adresse: Bei zwei schnellen Starts meldet der zweite falsch „keine Anzeige“. Nachgestellt | Adresse prüfen, bevor `none` gilt |
| KERN33-11 | P2 | umbau | Warten ohne Terminal bleibt ruhig | `leaveWhenFree` liest jede Sekunde alle Transkripte neu; gemessen 1,8 s je Aufruf bei 2000 Sessions. Nur mit einem Fenster im Tray | vorhandenen Stand nehmen, vor dem Ende einmal frisch prüfen |

**Fragen an den Nutzer** (über den Art-Director): Nimmt E263 Abmelden und Herunterfahren aus? Hält ein eingeschalteter Autopilot, der gerade nichts startet, den Kern?
