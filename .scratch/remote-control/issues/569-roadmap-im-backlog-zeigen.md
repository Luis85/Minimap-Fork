---
stage: verify
---

# 569: Die Roadmap im Backlog zeigen

**What to build:** Im Backlog am Handy gibt es neben „Arbeit“ und „Features“ eine lesende Ansicht „Roadmap“: was als Nächstes erscheint, wie weit es ist und worauf es wartet.

**Type:** task

**Blocked by:** 570

**Status:** claimed

Lesen und Rechnen baut 570. Verwandt: projektkarte/13 (Roadmap in der App, eigener Platz noch offen), 451 (Umschalter; behält den Rest), 325 (heutiger Umschalter „Arbeit“ und „Features“), workflow-board/101 (Folge einzelner Tickets).

**Entschieden vom Nutzer am 1. Januar 2027:** Die Ansicht gehört zum Factory-Ziel und hat Vorrang, in der ersten Fassung nur lesend. Umordnen kommt danach. Meilensteine, Pläne und Releases erscheinen nicht im Umschalter; der Platz für weitere Einträge muss reichen.

**Entschieden vom Nutzer am 2. Januar 2027:** Für die Roadmap gilt die ruhige Variante aus dem Entwurf (`arbeit/ux-zielbild-session`, `4785ab711f`). Die Liste hebt Vorschläge und Wartegründe hervor. Ein Tipp zeigt die Entscheidung mit Datum und Person sowie den Stand des Vorhabens.

## Abnahmekriterien

- [x] Der Umschalter hat „Arbeit“, „Features“ und „Roadmap“; bei 320 px Breite bleibt Platz für weitere Einträge.
  - Prüfung: standard · Komponententest und Bild bei 320 px
  - Beleg: test · PullsKept.test.ts prüft alle drei Ansichten, Filter und Neu laden. roadmap-am-handy-lesen.e2e.mjs zeigt Auswahl und Release bei 320 px vollständig im Bild · ad60bbc62c
  - Beleg: screenshot · [Nordlicht bei 320 und 390 Pixel Breite](https://github.com/Luis85/Minimap-Fork/pull/71/artifacts/1) · ad60bbc62c
- [x] Die Vorhaben kommen aus `docs/ueberblick/roadmap.md`. Fehlt sie oder ist sie unlesbar, sagt die Ansicht es, und nichts wird geschrieben.
  - Prüfung: critical · Unit-Test je Fall
  - Beleg: test · tests/unit/main/remote-control/roadmap.test.ts prüft beide Fehler und die unveränderten Dateien. ProjectGate.test.ts verwirft veraltete Antworten beim Projektwechsel · ad60bbc62c
- [x] Das nächste Release steht einmal oben. Die Liste kennzeichnet Vorschläge und zeigt, worauf ein Vorhaben wartet. Die Entscheidung steht in den Details. „Nicht“ ist eingeklappt.
  - Prüfung: standard · Komponententest
  - Beleg: test · RoadmapView.test.ts und roadmap-am-handy-lesen.e2e.mjs prüfen das einmalige Release, den Vorschlag, den Wartegrund, die Entscheidung im Blatt und die geschlossene Gruppe · ad60bbc62c
- [x] Die Release-Karte trennt geschlossene Tickets und ausstehende Abnahmen. Fehlt der verknüpfte Plan, steht dort der Grund ohne Ersatzzahl aus dem Epic.
  - Prüfung: standard · Komponententest mit und ohne Plan
  - Beleg: test · RoadmapView.test.ts prüft fehlenden Plan und unvollständiges Board. progress.test.ts deckt mehrere Prüfspalten, Archiv und abgesagte Releases ab · ad60bbc62c
- [x] Es geht ohne GitHub und ohne Git-Repository.
  - Prüfung: critical · Test am Hauptprozess
  - Beleg: test · serve-core.roadmap.test.ts liest aus einem echten Ordner ohne Git. tests/unit/main/remote-control/roadmap.test.ts prüft den Geräteweg ohne Zusatzrechte · ad60bbc62c

## Comments

- 2027-01-02, angelegt von der Inbox der Factories aus den Antworten von Product Manager, Architekt und UX Designer.
- 2027-01-02, die Entscheidung zur Liste und die Felder für Release 0.1.0 übernommen. Grundlage ist die Leseoperation aus Ticket 570.
- 2027-01-02, Gegenprobe auf dem Ausgangsstand. `node tests/e2e/run.mjs --files=jobs/18-vom-handy-weiterarbeiten/roadmap-am-handy-lesen.e2e.mjs` meldete für die Option „Roadmap“ `Expected: 1, Received: 0` (Exit 1). Mit der Ansicht bestand der Durchlauf.
- 2027-01-02, unabhängiges Review. Der Stand verknüpfter Bereiche fehlt zunächst im Blatt, ein nicht lesbares Board blendet das Release aus und offen archivierte Tickets verfälschen die Abnahme. Alle drei Fälle erhielten eine Korrektur mit Regressionstest.
- 2027-01-02, erste Prüfungen gegen `origin/ticket/remote-control-570`. `npm run check:push` (Exit 1) meldete `PullList.vue: 158 > 150`, `remote/index.ts: 401 > 400` und `adr-nummern.test.ts:166 Test timed out in 5000ms`. `npm run quality:change` (Exit 1) meldete die Templates von PullList (29/46) und RoadmapView (29/84). Die Roadmap hat jetzt eine eigene Seite im Ansichtsregister, mit getrennten Zeilen, Gruppen und Details.
- 2027-01-02, nach dem Abgleich mit #66 liegt die Gerätefreigabe für `roadmap.read` in dessen Wegeliste. Dieser PR ergänzt `GET /roadmap/` für das gewählte Projekt. Auf `dd82bc3648` bestanden 146 gezielte Tests, `npm run check:push -- --basis=origin/ticket/remote-control-570` und `npm run quality:change -- --base origin/ticket/remote-control-570` (ohne lokale Coverage).
- 2027-01-02, erster lokaler Lauf `npm run check:fast -- origin/ticket/remote-control-570` (Exit 1). 28.852 betroffene Tests bestanden. Beim Lesen der Doku liefen 7 Tests in Zeitgrenzen. `typecheck-parts`, `typecheck-vue` und `board-operations` meldeten „Test timed out in 15000ms“ bzw. „5000ms“ und bestanden mit mehr Zeit. `serve-core.checks.test.ts:333` meldete auch im Einzellauf „Timed out in waitFor!“. Die Messung mit 15 s zeigte die erwarteten Zustände. In der laufenden E2E-Stufe lag der Rastertest mit 20 Kacheln bei 598 ms (Grenze 500 ms). Beide Fälle werden ohne parallele Last nachgeprüft.
- 2027-01-02, [GitHub-Lauf auf dd82bc3648](https://github.com/Luis85/Minimap-Fork/actions/runs/53292854783/job/165042889675), Schnellprüfung, Exit 1. `RoadmapView.vue:58:33: Expected to return a value in computed property.` Lokal mit `vue/return-in-computed-property` reproduziert. Solange kein Vorhaben offen ist, gibt die Berechnung ausdrücklich `undefined` zurück. Die Vue-Regeln bestehen damit in allen geänderten Komponenten.
- 2027-01-02, [GitHub-Lauf auf 269fc84936](https://github.com/Luis85/Minimap-Fork/actions/runs/53294836011/job/165047993279), Schnellprüfung. Oxlint bestanden, `npm run quality:static` (Exit 1) meldete „Duplicate exports (1) … readRoadmap“. Der Handyabruf heißt jetzt `fetchRoadmap`, der Parser behält `readRoadmap`. Der vollständige statische Lauf und die Typprüfung der Handyoberfläche bestanden lokal.
- 2027-01-02, [Entwurf grün auf ad60bbc62c](https://github.com/Luis85/Minimap-Fork/actions/runs/53296592272). Alle 343 ausgewählten Linux-E2E-Fälle bestanden, darunter [die neue Handy-Journey](https://github.com/Luis85/Minimap-Fork/actions/runs/53296592272/job/165057217327). Lokal bestanden 146 gezielte Tests, die Typprüfung der Handyoberfläche, `npm run quality:static`, `npm run quality:change -- --base origin/ticket/remote-control-570` und `npm run check:push -- --basis=origin/ticket/remote-control-570`. Im kleinen Rechnermodus übernehmen die GitHub-Prüfungen Oxlint und die vollständige Typprüfung.
- 2027-01-02, lokaler Nachtest. Der Pflichtcheck aus `serve-core.checks.test.ts:333` bestand einzeln mit seiner ursprünglichen Frist. `node tests/e2e/run.mjs --affected=origin/ticket/remote-control-570` (Exit 1) meldete zunächst 338 von 343 bestanden. Beim Lauf nach `npm run build:e2e` bestanden der Rastertest, das Öffnen des Tickets aus dem Session-Baum und beide Prozessprüfungen (Azure-Abbruch und Ende des Kerns). In dieser Linux-Umgebung hat ein Hilfsprozess die beendeten Kindprozesse der Tests abgeholt.
- 2027-01-02, bekannte Grenze. `fortschritt-eines-pull-requests.e2e.mjs:71` meldete auch im Wiederholungslauf (32 von 33, Exit 1) bei Schritt 60 „viewport ratio 0“. Nach „Zurück“ sprang die bestehende PR-Liste beim Nachladen von Schritt 60 zurück an den Anfang. Die Sichtprobe mit Positionsmessung reproduzierte das auch auf der Basis `aa316978a1`. Beide originalen Handy-Tests für PR-Fortschritt und Roadmap bestanden anschließend zusammen. Die allgemeine Navigation bleibt eigene Folgearbeit.
- 2027-01-02, Abgleich mit dem lokalen Minimap-Stand. Handy und `npm run ueberblick` lieferten dieselben 16 Vorhaben in derselben Reihenfolge und für 0.1.0 dieselben Spalten. Mit Nordlicht im gekoppelten Zweitfenster unter Linux geprüft, einschließlich Nachladen nach einer Dateikorrektur. Ein physisches Handy und weitere Betriebssysteme sind offen.
