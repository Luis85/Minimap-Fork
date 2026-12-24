---
title: "Releases"
description: "Releases im Feature Backlog planen und festhalten: Version, Daten, Status und Umfang aus Epics, Features und Tickets, eine Markdown-Datei je Release."
epic: "releasing-and-publishing"
---

# Releases

Heute gibt es keinen Ort, an dem steht, was in ein Release gehört, wann es erscheinen soll und was es am Ende enthielt. Der Umfang des ersten Releases steht von Hand als Tabelle in [release/spec.md](../release/spec.md); ob er erledigt ist, muss man Ticket für Ticket nachsehen. Wer ein Release plant, will den Umfang aus Epics, Features und Tickets zusammenstellen, den Fortschritt sehen und beim Veröffentlichen festhalten, was wirklich drin war.

Für wen: Entwickler und Teams, die mit Minimap und Agenten ein Produkt bauen und in Releases ausliefern. Sie planen in Minimap und lesen dieselben Dateien im Repository, auch ohne Minimap.

Drei Bereiche haben ähnliche Namen und sind getrennt:

- [`release`](../release/spec.md) sammelt die Freigabekriterien des Early-Access-Releases (Epic `early-access-release`). Er bleibt dafür bestehen (D7).
- [`release-workflow`](../release-workflow/spec.md) baut Pakete, Tags und GitHub-Releases in `.github/workflows/pakete.yml` (Anleitung `docs/howto/beta-release.md`).
- `releases` (dieser Bereich) plant und dokumentiert Releases in Minimap. Er baut nichts (D2).

„Release“ ist ein eigenes Wort und nicht die *Fassung* eines Workflows: „Veröffentlichen“ im Bereich [Workflows](../workflows/spec.md) legt eine unveränderliche Fassung einer Workflow-Definition an. Ein Release ist ein Stand des Produkts (Eintrag **Release** in `GLOSSARY.md`, [ADR 0042](../../docs/adr/0042-releases-als-markdown-dateien-im-backlog.md)).

## Entscheidungen

Aus dem Grilling vom 2026-12-20.

- **D1 Eine Datei je Release.** Jedes Release ist eine Datei `.scratch/releases/plan/<version>.md`. Die Dateien liegen unter `plan/`, damit sie weder als Feature noch als Ticket gelten. Frontmatter: `schema_version: 1`, `version`, `name`, `planned_release_date`, `release_date`, `status`, `scope` und nach dem Veröffentlichen `shipped`. Darunter freier Markdown-Text.
- **D2 Nur Plan und Nachweis.** Ein Release in Minimap hält Umfang, Daten und Status fest. Minimap baut, taggt und veröffentlicht vorerst nichts auf GitHub. Die Verbindung zum Release-Workflow kommt mit `release-workflow/04`. Geändert durch D19: Minimap löst den Release-Workflow aus und zeigt seinen Stand.
- **D3 Umfang nur in der Release-Datei.** `scope` ist eine Liste aus `- epic: <id>`, `- feature: <bereich>` und `- ticket: <bereich>/NN`. Tickets und `spec.md` werden dafür nicht geändert.
- **D4 Version, Status und Fortschritt.** Die Version ist SemVer mit Vorabversionen (`0.2.0-beta.1`), eindeutig und gleich dem Dateinamen. Den Status setzt man von Hand: geplant, in Arbeit, veröffentlicht, abgesagt. Der Fortschritt kommt aus den Tickets und steht als Wort da („12 von 30 Tickets erledigt“). Ab „veröffentlicht“ ist `release_date` Pflicht.
- **D5 Offener Umfang, dann fest.** Solange das Release offen ist, gelten Epics und Features im Umfang lebendig: Neue Tickets darin gehören dazu. Bei „Veröffentlichen …“ schreibt Minimap nach einem Diff die Liste der erledigten Tickets als `shipped`. Danach ist das Release fest.
- **D6 Ansicht im Feature Backlog.** Eine Ansicht „Releases“ im Feature Backlog zeigt die Liste, die Seite eines Releases und die Auswahl des Umfangs. Es gibt keinen neuen Ribbon-Bereich. Zuerst kommt ein Clickdummy. Die Liste ist seit D14 eine Planungsfläche mit Bahnen.
- **D7 Erstes Release 0.1.0.** Der Umfang aus `release/spec.md` wird das erste Release `0.1.0`, mit den dort genannten Tickets als Umfang. Der Bereich `release` bleibt für seine Freigabekriterien.
- **D8 Schreiben mit Diff gegen den gelesenen Stand.** Änderungen auf der Seite eines Releases schreiben Frontmatter und Umfang erst nach einem Diff, und nur auf den Stand, den Minimap gelesen hat (`expect`, wie bei `ENVIRONMENT.md` in `src/main/environment/environment-file.ts`). Dafür braucht es keine zusätzlichen Rechte.
- **D9 Veröffentlichen mit offenen Tickets.** „Veröffentlichen …“ listet die Tickets im Umfang, die nicht erledigt sind. Jedes wird in ein anderes offenes Release verschoben oder weggelassen. Nur erledigte kommen in `shipped`. Ein veröffentlichtes Release öffnet die Oberfläche nicht wieder; das geht nur von Hand in der Datei.
- **D10 Ein Ticket in mehreren Releases.** Ein Ticket darf in zwei offenen Releases stehen. Die Oberfläche zeigt das als Wort („in 2 Releases“) und blockiert nichts.
- **D11 Lesen mit Valibot je Feld.** Gespeicherte und fremde Daten liest Minimap mit Valibot je Feld. Ein ungültiges Feld gilt als nicht gesetzt. Eine kaputte Datei zeigt Minimap mit ihrem Grund. Vorbilder: `src/shared/agent-profiles/model.ts`, `src/shared/environment-file/read.ts`.
- **D12 Nenner des Fortschritts.** Tickets mit `wontfix` und archivierte, nicht erledigte Tickets zählen weder als erledigt noch im Nenner; die Seite nennt sie als Wort („2 verworfen“). Tickets eines Features mit `Status: sunset` ebenso.
- **D13 Abgesagt.** Ein abgesagtes Release lässt sich in der Oberfläche wieder auf geplant setzen. Solange es abgesagt ist, ist es nicht offen: kein Ziel in „Veröffentlichen …“, zählt nicht für „in 2 Releases“.

## Festlegungen beim Aufschreiben

Diese Punkte haben die Entscheidungen offen gelassen; sie sind hier festgelegt, damit die Tickets zusammenpassen. Wer sie anders will, ändert sie hier und in den Tickets.

1. **Status als englische Kennung.** In der Datei steht `planned`, `in-progress`, `released` oder `cancelled`, wie `resolved` in Tickets. Die Wörter „geplant“, „in Arbeit“, „veröffentlicht“, „abgesagt“ (englisch „planned“, „in progress“, „released“, „cancelled“) kommen aus dem Katalog. Fehlt der Status oder ist er ungültig, gilt das Release als geplant.
2. **Offen** heißt: Status geplant oder in Arbeit. Nur offene Releases nehmen in „Veröffentlichen …“ Tickets auf (D9) und zählen für „in 2 Releases“ (D10).
3. **Erledigt** heißt: `isDone` in `src/shared/workflow/board.ts`. Die Regel wird nicht neu geschrieben.
4. **Basisordner.** Der Ordner ist `<Basisordner>/releases/plan/`, in der Vorgabe `.scratch/releases/plan/` (`root` in `.minimap/workflow.json`). Fehlt der Ordner, gibt es noch keine Releases; das erste „Neues Release …“ legt ihn an. Der Ordner `releases/` mit nur `plan/` darin ist kein Feature.
5. **Version.** SemVer 2.0.0 ohne Präfix `v` und ohne Build-Metadaten (`+…`), weil sie keine Reihenfolge haben. Die Liste ordnet nach SemVer. Die Version ändert sich nach dem Anlegen in der Oberfläche nicht, denn sie ist der Dateiname; umbenennen geht von Hand.
6. **Daten** als Zeichenkette `JJJJ-MM-TT`. `release_date` darf leer sein, solange das Release nicht veröffentlicht ist.
7. **Nach dem Veröffentlichen** lesen Seite und Fortschritt `shipped`, nicht mehr den lebendigen Umfang. `scope` bleibt als Plan stehen.
8. **Zwei Dateien beim Verschieben (D9).** Verschiebt „Veröffentlichen …“ Tickets in ein anderes Release, zeigt der Diff alle betroffenen Dateien. Vor dem Schreiben prüft Minimap den gelesenen Stand jeder Datei; hat sich eine geändert, schreibt es keine. Es schreibt erst die Ziel-Releases, zuletzt das veröffentlichte. Bricht es dazwischen ab, steht ein Ticket höchstens in zwei Releases, was D10 erlaubt.
9. **Text und unbekannte Schlüssel bleiben.** Schreiben ändert nur die Felder, die sich ändern; Markdown-Text, unbekannte Schlüssel, Kommentare, Reihenfolge, BOM und Zeilenenden bleiben (wie bei `ENVIRONMENT.md`).

## Release-Planung

Entscheidungen vom 2026-12-24, vor dem Clickdummy. Konzeptseite mit Use Cases, User-Flow und Drahtmodellen: [Release-Planung Konzept](https://claude.ai/artifact/7qr9TFF471r7funNJGVqm4) (privat). D14 und D16 bis D21 hat der Nutzer vor dem Clickdummy entschieden, D15, D22 und D23 in Runde 1 am Clickdummy ([Review-Seite](https://claude.ai/artifact/LsXSUHw2fLDRD1MGbt2DMq), privat); D24 und D25 zeigt der Clickdummy, der Nutzer hat Runde 1 mit „Passt so“ abgenommen.

- **D14 Planungsfläche mit Bahnen.** Die Ansicht „Releases“ im Feature Backlog (D6 bleibt) ist eine Planungsfläche: links der Backlog als Baum aus Epics, Features und Tickets, rechts je Release eine Bahn in der Reihenfolge der Versionen. Eine Karte auf eine Bahn ziehen heißt ein Eintrag in `scope` (D3 bleibt); es gibt keine Positionen und keine zweite Datei. Die Bahn ersetzt die Liste der Releases aus D6. Eine freie Fläche (Canvas mit Rahmen je Release) gibt es hier nicht.
- **D15 Ziehen verschiebt.** Eine Karte von einem Release in ein anderes ziehen verschiebt sie; „Auch in … einplanen“ im Menü der Karte lässt sie in beiden (D10). Zurück in den Backlog nimmt sie aus dem Umfang. Veröffentlichte und abgesagte Releases nehmen nichts auf.
- **D16 Sammeln, dann Diff.** Züge auf der Planungsfläche schreiben nicht einzeln. „n Änderungen · Speichern …“ zeigt einmal den Diff aller betroffenen Release-Dateien und schreibt dann nach Festlegung 8 (D8 bleibt).
- **D17 Tickets im Release anlegen.** „Neues Ticket …“ auf einer Bahn legt ein Ticket an und nimmt es in den Umfang. Ein Feature ist dabei möglich, aber nicht nötig: Ein Ticket darf nur zum Release gehören; wo es dann liegt, sagt D22.
- **D18 Freigabe prüfen.** Die Seite eines Releases zeigt Freigabekriterien mit Stand und die Risiken des Releases: Zieldatum überschritten, blockierte Tickets, Tickets in zwei Releases.
- **D19 Pipeline auslösen.** Aus einem Release lässt sich der Release-Workflow starten (Entwurf, Pakete, Tag); die Seite zeigt seinen Stand. Das ändert D2: Minimap plant und dokumentiert nicht mehr nur. Gebaut wird weiter in `pakete.yml` (`release-workflow`).
- **D20 Release Notes.** Aus den ausgelieferten Tickets entsteht ein Entwurf der Release Notes im Text der Release-Datei.
- **D21 Nachbeobachtung.** Die Seite eines veröffentlichten Releases zeigt, was danach zu ihm gemeldet wurde (Fehler, Nachtläufe).
- **D22 Lose Tickets in einem eigenen Ordner.** Ein Ticket ohne Feature (D17) liegt in einem Ordner für lose Tickets, unabhängig vom Release (Arbeitsname `.scratch/releases/tickets/NN-slug.md`). So wechselt es das Release (D15) oder steht in zweien (D10), ohne dass die Datei umzieht. Nicht gewählt: ein Ordner je Release (`plan/<version>/issues/`).
- **D23 Freigabekriterien als Liste mit Ticket-Bezug.** Die Freigabekriterien (D18) sind eine Liste in der Release-Datei. Ein Eintrag kann auf ein Ticket zeigen, dann kommt sein Stand von dort („erfüllt“, „läuft“, „offen“); ein Eintrag ohne Ticket wird von Hand abgehakt. Nicht gewählt: alle Tickets eines Bereichs als Kriterien; eine Liste ganz ohne Tickets.
- **D24 „Offen“ und „Abgeschlossen“.** Die Planungsfläche zeigt nur offene Releases als Bahnen. Ein Umschalter im Kopf („Offen n · Abgeschlossen n“) wechselt zur Liste der veröffentlichten und abgesagten Releases; sie stehen nicht als eingeklappte Bahnen am Ende (ändert D6 an dieser Stelle).
- **D25 Pipeline im eigenen Reiter.** „Release-Entwurf starten …“ steht im Reiter „Pipeline“ der Seite eines Releases, getrennt von „Veröffentlichen …“ (D9). „Veröffentlichen …“ schreibt die Release-Datei und startet nichts.

Das Dateiformat unten und die Tickets 02 bis 06 decken D17 bis D25 noch nicht ab; das Verfeinern ergänzt das Format (lose Tickets, Kriterien, Release Notes, Stand der Pipeline) und schneidet die Tickets dazu.

### Use Cases

| Nr. | Use Case | Ergebnis | Entscheidung |
|---|---|---|---|
| UC1 | Release anlegen | Version, Name, Zieldatum; eine leere Bahn | D1, D4 |
| UC2 | Umfang einplanen | Epic, Feature oder Ticket aus dem Backlog auf eine Bahn gezogen | D14 |
| UC3 | Umplanen | Karte in ein anderes Release oder zurück in den Backlog | D15 |
| UC4 | Fortschritt sehen | je Release, Epic und Feature: erledigt, läuft, braucht dich, blockiert | D4, D12 |
| UC5 | Risiken erkennen | Datum überschritten, blockiert, nicht eingeplant, in 2 Releases | D10, D18 |
| UC6 | Freigabe prüfen | Freigabekriterien mit Stand | D18 |
| UC7 | Veröffentlichen | offene Tickets verschoben oder weggelassen, `shipped` geschrieben | D5, D9 |
| UC8 | Pipeline auslösen | Release-Workflow gestartet, Stand sichtbar | D19 |
| UC9 | Release Notes ableiten | Entwurf im Text der Release-Datei | D20 |
| UC10 | Nachsehen und nachbeobachten | was drin war, was danach gemeldet wurde | D7, D21 |
| UC11 | Ticket im Release anlegen | neues Ticket im Umfang, mit oder ohne Feature | D17 |

### User-Flow

1. Im Feature Backlog auf „Releases“ wechseln: links der Backlog, rechts die Bahnen.
2. „Neues Release …“: Version, Name, Zieldatum.
3. Karten aus dem Backlog auf die Bahn ziehen; der Filter „nicht eingeplant“ zeigt, was keinem offenen Release gehört. „Neues Ticket …“ auf der Bahn legt eines an.
4. „n Änderungen · Speichern …“: Diff aller betroffenen Release-Dateien, dann schreiben.
5. Verfolgen: Die Bahn nennt den Stand als Wort und Balken; ein Epic oder Feature öffnet sein Board.
6. Umplanen: Karten ins nächste Release ziehen, Zieldatum auf der Seite des Releases ändern.
7. Freigabe prüfen auf der Seite des Releases: offene Tickets, Freigabekriterien, Risiken.
8. „Veröffentlichen …“: offene Tickets verschieben oder weglassen, Diff, `shipped`; danach Pipeline und Release Notes.
9. Nachsehen: Veröffentlichte und abgesagte Releases stehen unter „Abgeschlossen“ (D24) und lassen sich nur lesen.

## Dateiformat

`.scratch/releases/plan/0.2.0-beta.1.md`, offen:

```markdown
---
schema_version: 1
version: "0.2.0-beta.1"
name: "Releases im Backlog"
planned_release_date: "2027-01-15"
release_date: ""
status: "in-progress"
scope:
  - epic: "releasing-and-publishing"
  - feature: "updates"
  - ticket: "workflow-board/88"
---

# 0.2.0-beta.1: Releases im Backlog

Ziel, Hinweise für die Release Notes, bekannte Einschränkungen.
```

Nach „Veröffentlichen …“ (D5, D9):

```yaml
release_date: "2027-01-20"
status: "released"
shipped:
  - "releases/02"
  - "releases/03"
  - "updates/04"
```

Werte in Anführungszeichen, damit YAML Version und Daten nicht als Zahl oder Zeitpunkt liest. `scope` ist eine Liste von Einträgen mit genau einem Schlüssel. `shipped` ist eine Liste von Ticket-Kennungen `<bereich>/NN`.

### Umfang auflösen

- `epic: <id>`: alle Features, deren `spec.md` `epic: "<id>"` trägt, mit allen ihren Tickets.
- `feature: <bereich>`: alle Tickets unter `<bereich>/issues/`.
- `ticket: <bereich>/NN`: dieses Ticket.

Ein Ticket, das über mehrere Einträge kommt, zählt einmal. Ein Eintrag, der auf nichts zeigt (Epic, Feature oder Ticket gibt es nicht), heißt „nicht gefunden“ und zählt nicht im Fortschritt. Ein ungültiger Eintrag (kein bekannter Schlüssel, mehr als ein Schlüssel, falsches Muster) gilt als nicht gesetzt (D11) und erscheint als Problem der Datei.

### Zustand einer Datei als Wort

- **gültig**: alle Felder lesbar.
- **teilweise ungültig**: Einzelne Felder oder Einträge sind ungültig und gelten als nicht gesetzt; die Seite nennt sie. Dazu zählt „veröffentlicht“ ohne `release_date`.
- **ungültig**, mit einem Grund aus einer geschlossenen Menge: `unreadable` (nicht lesbar oder zu groß), `no-frontmatter`, `invalid-yaml`, `newer-schema` (`schema_version` größer als 1), `invalid-version` (fehlt oder ist kein SemVer nach Festlegung 5), `version-mismatch` (Version ungleich Dateiname). Ein ungültiges Release steht in der Liste mit seinem Grund und lässt sich nur öffnen, nicht bearbeiten.

### Status als Wort

| Kennung | Deutsch | Englisch | Fortschritt aus |
|---|---|---|---|
| `planned` | geplant | planned | lebendigem Umfang |
| `in-progress` | in Arbeit | in progress | lebendigem Umfang |
| `released` | veröffentlicht | released | `shipped` |
| `cancelled` | abgesagt | cancelled | lebendigem Umfang |

## Nicht in diesem Bereich

- Pakete bauen, Tags setzen, GitHub-Releases anlegen: Das tut weiter `pakete.yml` (`release-workflow`); dieser Bereich löst es nur aus und zeigt den Stand (D19).
- Das Changelog der Pakete (`release-workflow/05`); der Entwurf der Release Notes gehört hierher (D20).
- Eine freie Fläche mit Positionen, Notizen und Pfeilen (D14; Epic Whiteboards).
- Felder in Tickets oder `spec.md` für Releases (D3, ADR 0042).
- Ein veröffentlichtes Release in der Oberfläche wieder öffnen (D9).
- Ein eigener Ribbon-Bereich (D6).

## Offen für später

1. **Anbindung an die Pipeline** (`release-workflow/04`): ob „Veröffentlichen …“ den Release-Entwurf startet oder auf ihn wartet, und ob Tag und Commit in die Release-Datei kommen.
2. **Release am Ticket**: ob Board und Ticketdetails zeigen, in welchem Release ein Ticket steht.
3. **Lose Tickets (D22)**: Name des Ordners und Glossareintrag; wie ein loses Ticket in `scope` steht (heute `<bereich>/NN`) und ob das Board es zeigt.
4. **Form eines Freigabekriteriums (D23)**: Feld im Frontmatter oder Checkliste im Text der Release-Datei, und wie der Bezug auf ein Ticket geschrieben wird.

## Tickets

[issues/](issues/)

- [01](issues/01-clickdummy-releases-ansicht.md) Clickdummy der Releases-Ansicht
- [02](issues/02-modell-und-lesen-der-release-dateien.md) Modell und Lesen der Release-Dateien
- [03](issues/03-hauptprozess-liest-beobachtet-und-schreibt-releases.md) Hauptprozess liest, beobachtet und schreibt Releases
- [04](issues/04-releases-ansicht-im-feature-backlog.md) Releases-Ansicht im Feature Backlog
- [05](issues/05-veroeffentlichen-mit-shipped.md) Veröffentlichen mit offenem Umfang und `shipped`
- [06](issues/06-erstes-release-0-1-0.md) Erstes Release 0.1.0 aus `release/spec.md`
