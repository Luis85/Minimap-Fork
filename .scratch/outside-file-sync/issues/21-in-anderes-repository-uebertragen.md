# 21: Freigegebene Dateien in ein anderes Repository übertragen

**What to build:** Ein Projekt überträgt freigegebene Dateien und Ordner in festgelegte Ordner eines anderen Repositorys, auf einen gewählten Branch, mit Vorschau und Protokoll. Der erste Schnitt startet von Hand.

**Type:** task

**Blocked by:** remote-control/565, remote-control/566

**Status:** needs-triage

Verwandt: 05 bis 07 (Vorschau, Konflikte, Sicherung in die andere Richtung), 18 (Automatik), workflows/20 (Auslöser und Zeitpläne)

## Anlass

Der Nutzer am 01.01.2027: „Ich muss auch solche use-cases abbilden können: Wir haben ein Main Repo, ein Repo in dem Astro läuft und eine statische Webseite aus freigegebenen Content des Mains aufbaut, ein Repo in anderer Struktur in das wir auf einen branch freigegebene dateien und ordner in konfigurierbare ordner syncen, ein repo in das docs generiert werden aus inhalten des main repos“

**Nutzen:** Inhalte werden einmal gepflegt und erscheinen dort, wo sie gebraucht werden, ohne Kopieren von Hand und ohne dass Unfertiges mitgeht.

## Befund

Dieser Bereich holt heute Dateien von außen ins Projekt, mit Vorschau, Konflikten, Sicherung und Automatik. Nach außen schreibt er nichts.

## Die drei Fälle

| Fall | Was übertragen wird | Was danach geschieht | Hier dabei |
| --- | --- | --- | --- |
| Anderes Repository, andere Struktur | freigegebene Dateien und Ordner | nichts | ja, das ist der erste Schnitt |
| Website mit Astro | freigegebener Inhalt in den Inhaltsordner | das Ziel baut die Seite selbst | die Übertragung ja, der Bau nein |
| Erzeugte Dokumentation | das Ergebnis eines Skripts oder Agenten | nichts | nein, eigenes Ticket danach: erst erzeugen, dann übertragen |

Ein Modell trägt alle drei: Quelle, Zuordnung, Ziel, Auslöser. Es geht immer in eine Richtung. Ändert jemand etwas im Ziel, kommt es nicht von selbst zurück.

## Abnahmekriterien

- [ ] Je Ziel legt der Nutzer fest, welche Datei oder welcher Ordner der Quelle in welchen Ordner des Ziels kommt, dazu Repository und Branch. Zwei Zuordnungen auf dieselbe Zieldatei lehnt Minimap ab.
  - Prüfung: standard · Unit-Test, Komponententest
- [ ] Übertragen wird nur, was freigegeben ist. Was das heißt und wo es steht, ist vor dem Bau entschieden. Ist die Freigabe nicht lesbar, geht nichts hinaus.
  - Prüfung: critical · Test am Hauptprozess, unabhängige Sicherheitsprüfung
- [ ] Vor jedem ersten Lauf und nach jeder Änderung der Zuordnung zeigt eine Vorschau je Datei: neu, geändert, entfällt, unverändert. Ohne Bestätigung schreibt Minimap nichts.
  - Prüfung: critical · Test am Hauptprozess · Nutzer
- [ ] Gelesen wird ein fester Commit der Quelle, nicht der Arbeitsordner.
  - Prüfung: critical · Test mit ungesicherter Änderung
- [ ] Wurde eine Datei im Ziel von Hand geändert, überschreibt oder löscht Minimap sie nicht ungefragt. Der Nutzer entscheidet je Datei.
  - Prüfung: critical · Test am Hauptprozess je Fall
- [ ] Entfällt eine Datei in der Quelle, löscht Minimap im Ziel nur, was es selbst dorthin gebracht hat, und erst nach der Vorschau.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Im Ziel entsteht ein Commit auf dem gewählten Branch, der den Commit der Quelle nennt. Bricht der Lauf ab, bleibt der Branch, wie er war.
  - Prüfung: critical · Test mit Abbruch nach jedem Schritt
- [ ] Ohne das Recht auf das Ziel-Repository schreibt nichts, auch keine Automatik. Pushen ist ein eigener, ausdrücklicher Schritt.
  - Prüfung: critical · Test je Recht
- [ ] Dateien mit Zugangsdaten gehen nie mit. Ist das Ziel öffentlich oder nicht feststellbar, sagt Minimap das vor dem Lauf.
  - Prüfung: critical · Test am Hauptprozess, unabhängige Sicherheitsprüfung
- [ ] Verweise nach außen und Pfade aus der Zuordnung führen nie aus Quelle oder Ziel hinaus.
  - Prüfung: critical · Test je Betriebssystem
- [ ] Ein Protokoll nennt je Lauf Zeit, Quellcommit, Zielcommit, Zahl der Dateien und wer ihn ausgelöst hat.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Es geht zwischen zwei lokalen Repositorys ohne GitHub und ohne Internet.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Derselbe Lauf noch einmal ändert nichts und erzeugt keinen Commit.
  - Prüfung: standard · Test am Hauptprozess

## Nicht in diesem Schritt

Auslöser nach Freigabe, Merge oder Zeitplan, Erzeugen von Inhalten, Bauen und Veröffentlichen einer Website, der Rückweg vom Ziel zur Quelle.

## Offen

- **Was heißt „freigegeben“?** Entscheidet der Nutzer. Möglich sind: was im Haupt-Branch liegt, eine Angabe in der Datei oder ein eigener Ordner.
- **Wo gehört es technisch hin?** Eigener Dienst, Schritt eines Workflows oder Umkehrung dieses Bereichs. Klärt der Solution Architekt.

## Comments

- 01.01.2027, Product Manager: Angelegt nach dem Wunsch des Nutzers, über den Orchestrator gemeldet. Rang offen.
- 01.01.2027, Product Manager: Die Regel „im Ziel von Hand Geändertes bleibt“ gilt wortgleich für das Verteilen des Delivery Systems in andere Projekte (delivery-system/09 und 10). Wer zuerst baut, baut sie für beide.
- 02.01.2027, Product Manager: Vorschlag des Solution Architekten, noch nicht beschlossen: ein Workflow-Schritt über einen gemeinsamen Abgleichdienst mit Vorschau und Versionsprüfung; die Freigabe nennt den genauen Stand der Quelle und das Ziel. Was „freigegeben“ heißt, entscheidet weiter der Nutzer.
