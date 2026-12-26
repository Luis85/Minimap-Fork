# Freigabe des zweiten Meilensteins vorbereiten: Umbau (#369)

Basis der Prüfung ist der übertragene Schnitt `4576046ce26124dd54c3928e0c73a1d461f89d09`. Geprüft wird erst der Commit, den der Merge-Koordinator unter `cut` einträgt. Angesehen am 26. Dezember 2026, 00:00 UTC, auf `pr-369/stand-m2` `2b62f33dcfc52b3861fe2061abdb5686e8194072`; hier fällt kein Urteil.

## Was dazugehört

- Bauauftrag: 41 Tickets bis zum Hypothesentest workflow-board/68, darin erweiterungen/96 und 97 sowie agenten-zugriff/65 und 68. Der Leitstand (`lauf.json`) führt 37; diese vier fehlen dort. Vor dem Schnitt angleichen.
- Merge-Commits gibt es bisher zu agenten-zugriff/32, 33, 34, 35, 36, 38, 39, 40, 41, 43, 50 und workflow-board/67, laut Merge-Koordinator dazu erweiterungen/96 und agenten-zugriff/68. Kein Kriterium der 37 trägt einen Haken.
- `main` bis `b7c74b58d` ist enthalten.

## Zuschnitt: „Kern ohne Fenster“ vorab allein

**Entschieden** (Art-Director, 26. Dezember 2026, 00:09 UTC): ja. Der Schnitt nimmt, was in `pr-369/stand-m2` steckt, sobald M2-60 behoben und die CI grün ist; Neues wartet nicht mehr mit. Beschreibung und `docs/breaking-changes.md` sagen, dass die Hypothese noch nicht belegt ist. Der Halt nach workflow-board/68 bleibt. Die Folge der Hypothese prüft das Produkt darum erst am nächsten Schnitt.

Die Frage war:

Reicht der Schnitt bis zum Hypothesentest, oder geht „Der Kern läuft ohne Fenster“ (die zwölf Tickets oben, `minimap serve`, `stop`, `token`, Katalog, feste MCP-Werkzeuge) vorher allein?

Empfehlung: vorher allein, wenn diese Pakete „frei“ sind. Es ist für sich nutzbar, der Unterschied zu M1 umfasst schon 782 Dateien, und jeder Tag länger bringt neue Konflikte mit `main`. Dagegen spricht: Die neue Tür kommt dann ins Hauptprojekt, bevor die Hypothese belegt ist. Beschreibung und `docs/breaking-changes.md` müssten das sagen; der Halt nach workflow-board/68 bleibt.

## Was die drei Prüfer am Schnitt ansehen

**Produkt**
- `minimap serve`, `stop` und `token` für sich nutzbar: anlegen, benutzen, widerrufen, beenden, je mit Hilfe und verständlichem Grund.
- Folge der Hypothese einmal selbst ohne Fenster: Ticket anlegen, lesen, verschieben; der Nutzer sieht dasselbe im Board.
- Laufende Arbeit: Endet der Kern nie, solange eine Session schreibt? Nie zwei Schreiber in einer Session, auch wenn App und Kern nacheinander starten.
- Bestehende Nutzer: `docs/breaking-changes.md` gegen das tatsächliche Verhalten, alte Tokens, alte Akten.

**UX**
- Befehle im Terminal: Hilfe, Fehler, Exitcodes, Strg+C, umgeleitete Ausgabe, `--json`, Deutsch und Englisch.
- App: Freigaben, Notstopp, beschädigte Akten in der Liste, Board nach einer Änderung von außen; mit Bildern, hell und dunkel, schmal, Tastatur und Fokus.

**Architektur**
- Ein Tor für alle: Regel aus agenten-zugriff/50 mit Gegenprobe, schrumpfende Ausnahmelisten, keine Doppelwege.
- Rechte: Kein Token bekommt mehr, als der Mensch erteilt hat; was nur der Mensch darf, ist am Tor zu; die lokale Tür ist nur für das eigene Konto erreichbar.
- Zusammenspiel mit dem App-Rahmen `bee4e796d27995f3b5687cf65bb4d0de10d498bd`: Probe-Merge und Ausnahmelisten des Rahmens.

## Woran der erste Schnitt gehangen hat

- `main` läuft bis zum Übertrag weiter: ab dem Schnitt um Ruhe bitten.
- Der CI-Lauf auf genau dem Commit ersetzt die lokale Wiederholung der Tests; örtlich rote Dateien werden einzeln gegen sein Protokoll abgeglichen. `check:push -- --voll` läuft allein, nichts Schweres daneben, `oxlint` danach für sich.
- Bei laufender App vorher ein nachgebautes `claude` in den Pfad legen: „New feature“ startet von selbst eine Session.
- Beschreibung von #369 direkt vor dem Schnitt neu lesen; der Nutzer schreibt selbst daran.
- Vor dem Schnitt läuft `electron-e2e.yml` einmal von Hand, nur Linux (Merge-Koordinator).
