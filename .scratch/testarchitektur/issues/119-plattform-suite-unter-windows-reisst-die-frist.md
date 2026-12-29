# 119: Die Plattform-Suite unter Windows reißt auf langsamen Läufern die Zehn-Minuten-Grenze

**What to build:** Die Plattform-Suite unter Windows wird auch auf einem langsamen Läufer deutlich vor der Grenze fertig, ohne dass Tests wegfallen oder die Grenze steigt.

**Type:** bug

**Status:** needs-triage

## Befund

Fork, Commit `d4766948bd`, zweimal derselbe Schritt `npx vitest run --project platform`:

- Lauf 52541516948, Job 162564259967: 8:10 Minuten, grün.
- Lauf 52541521214, Job 162564346792: nach 10:00 Minuten abgebrochen. Fast alle Dateien waren fertig, kein Test war gescheitert. PTY, Paket und Paketstart liefen deshalb nicht.

Die längsten Dateien (langsamer Lauf, in Klammern der grüne): `main/git/git-folders` 310 s (201), `scripts/session-channel` 244 s (185), `main/app/data-folder/entries` 169 s (118), die drei Dateien `scripts/factory-command*` 106 bis 154 s (133 bis 159), `scripts/product-team` 142 s (112). Sie starten viele Git- und Node-Prozesse nacheinander.

## Abnahmekriterien

- [ ] Gemessen ist, welche Schritte in den längsten Dateien die Zeit kosten (Aufbau der Repositorys, Prozessstarts, Warten).
- [ ] Die Suite braucht unter Windows auf demselben Läufer höchstens sieben Minuten, oder sie läuft in zwei Teilen nebeneinander, die das Tor beide verlangt.
- [ ] Kein Test ist übersprungen, gelockert oder entfernt, und die Zeitgrenze ist nicht erhöht.
