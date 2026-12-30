# 440: Debug-Session am laufenden Server

**What to build:** Ein Agent dockt an den laufenden Server an, lauscht auf Ereignisse und wertet die Leistung aus, ohne ihn neu zu starten.

**Type:** task

**Status:** ready-for-agent

Verwandt: 311 (Ereignisse aus Minimap selbst), 313 (Hauptthread), 361 (Aufzeichnung), 391 (Protokoll im Journal)

## Anlass

Der Nutzer, 29.12.2026: „erstelle einen skill und alle nötigen tools um eine debug session mit dem server zu starten. Der agent "dockt" an den server an und lauscht auf events, wertet performance aus, etc.“

**Nutzen:** Bisher schrieb sich jede Session eigene Skripte zum Beobachten und Messen. Eines davon verschluckte über Stunden alle Meldungen, und Messungen waren schwer zu vergleichen.

**Abgrenzung zu 311:** Dort meldet Minimap Ereignisse selbst, mit Rechten je Chat. Hier liest ein Werkzeug von außen, was es schon gibt. Es ändert nichts am Produkt und sagt auch dann etwas, wenn der Server nicht mehr antwortet.

## Abnahmekriterien

- [x] Ein Befehl nennt Prozess, Stand, Last, Speicher und was seit dem letzten Start schiefging, ohne den Server zu verändern.
  - Prüfung: standard · Unit-Test, Lauf am echten Server
  - Beleg: `tests/unit/scripts/server-debug.test.ts`; am 29.12.2026 am laufenden Server (`dd7ac0669f`) ausgeführt
- [x] Lauschen gibt je Ereignis eine Zeile: Stillstand, Dauerlast, knapper Speicher, Warnung, Fehler, Start, Ende, Server weg und wieder da. Zustände melden nur Anfang und Ende. Der Wechsel der Protokolldatei verliert keine Zeile.
  - Prüfung: critical · Unit-Test
  - Beleg: `tests/unit/scripts/server-debug.test.ts`, „Wächter“ und „Folgen“
- [x] Eine Messung wird gespeichert und lässt sich mit einer früheren vergleichen; ein Neustart dazwischen verfälscht die Last nicht.
  - Prüfung: standard · Unit-Test, Lauf am echten Server
  - Beleg: `tests/unit/scripts/server-debug.test.ts`, „Messung“; eine Minute am laufenden Server gemessen
- [ ] Der Skill `debug-server` führt einen Agenten vom Andocken bis zum Bericht. Er hält ihn davon ab, den Server zu beenden oder Zugangsdaten aus dem Profil zu lesen.
  - Prüfung: standard · Nutzer

## Comments

- 29.12.2026, Umsetzung: Gebaut. Last, Speicher und Verbindungen gibt es nur unter Linux; unter macOS und Windows bleibt das Protokoll, dort nicht ausprobiert. Ein echter Absturz ist nur im Test nachgestellt. Der Skill ist noch in keiner eigenen Session benutzt worden, darum ist das letzte Kriterium offen.
- 30.12.2026, unabhängige Prüfung im Auftrag der Projektleitung (Stand `5be88cad46`): Der Befehl liest nur, kann den Server nicht beenden, liest keine Zugangsdaten, und die Messung enthält nur Zahlen und den Stand. Drei Befunde:
  - „rechnete“ schrieb die Rechenzeit dem Hauptthread zu, `cpuMs` zählt aber alle Threads. Jetzt steht da „der Prozess rechnete“, Anleitung und Skill verweisen für den Thread auf die Aufzeichnung.
  - Lief beim Andocken kein Server, stand da „SERVER WEG“, laut Anleitung also ein Absturz. Jetzt „KEIN SERVER“.
  - Schließt sich nur die Ausgabe, endet `lauschen` erst mit der nächsten Zeile. Steht jetzt in der Anleitung.
- 30.12.2026, Umsetzung: Am Server verpasste `lauschen --einmal` einen Stillstand von 10,9 s, weil er zwischen zwei Aufrufe fiel. Anleitung und Skill sagen jetzt, dass `auswerten` die Lücke zeigt.
