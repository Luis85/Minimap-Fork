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
- **D2 Nur Plan und Nachweis.** Ein Release in Minimap hält Umfang, Daten und Status fest. Minimap baut, taggt und veröffentlicht vorerst nichts auf GitHub. Die Verbindung zum Release-Workflow kommt mit `release-workflow/04`.
- **D3 Umfang nur in der Release-Datei.** `scope` ist eine Liste aus `- epic: <id>`, `- feature: <bereich>` und `- ticket: <bereich>/NN`. Tickets und `spec.md` werden dafür nicht geändert.
- **D4 Version, Status und Fortschritt.** Die Version ist SemVer mit Vorabversionen (`0.2.0-beta.1`), eindeutig und gleich dem Dateinamen. Den Status setzt man von Hand: geplant, in Arbeit, veröffentlicht, abgesagt. Der Fortschritt kommt aus den Tickets und steht als Wort da („12 von 30 Tickets erledigt“). Ab „veröffentlicht“ ist `release_date` Pflicht.
- **D5 Offener Umfang, dann fest.** Solange das Release offen ist, gelten Epics und Features im Umfang lebendig: Neue Tickets darin gehören dazu. Bei „Veröffentlichen …“ schreibt Minimap nach einem Diff die Liste der erledigten Tickets als `shipped`. Danach ist das Release fest.
- **D6 Ansicht im Feature Backlog.** Eine Ansicht „Releases“ im Feature Backlog zeigt die Liste, die Seite eines Releases und die Auswahl des Umfangs. Es gibt keinen neuen Ribbon-Bereich. Zuerst kommt ein Clickdummy.
- **D7 Erstes Release 0.1.0.** Der Umfang aus `release/spec.md` wird das erste Release `0.1.0`, mit den dort genannten Tickets als Umfang. Der Bereich `release` bleibt für seine Freigabekriterien.
- **D8 Schreiben mit Diff gegen den gelesenen Stand.** Änderungen auf der Seite eines Releases schreiben Frontmatter und Umfang erst nach einem Diff, und nur auf den Stand, den Minimap gelesen hat (`expect`, wie bei `ENVIRONMENT.md` in `src/main/environment/environment-file.ts`). Dafür braucht es keine zusätzlichen Rechte.
- **D9 Veröffentlichen mit offenen Tickets.** „Veröffentlichen …“ listet die Tickets im Umfang, die nicht erledigt sind. Jedes wird in ein anderes offenes Release verschoben oder weggelassen. Nur erledigte kommen in `shipped`. Ein veröffentlichtes Release öffnet die Oberfläche nicht wieder; das geht nur von Hand in der Datei.
- **D10 Ein Ticket in mehreren Releases.** Ein Ticket darf in zwei offenen Releases stehen. Die Oberfläche zeigt das als Wort („in 2 Releases“) und blockiert nichts.
- **D11 Lesen mit Valibot je Feld.** Gespeicherte und fremde Daten liest Minimap mit Valibot je Feld. Ein ungültiges Feld gilt als nicht gesetzt. Eine kaputte Datei zeigt Minimap mit ihrem Grund. Vorbilder: `src/shared/agent-profiles/model.ts`, `src/shared/environment-file/read.ts`.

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

- Pakete bauen, Tags setzen, GitHub-Releases anlegen oder veröffentlichen (D2; `release-workflow`).
- Changelog oder Release Notes erzeugen (`release-workflow/05`).
- Felder in Tickets oder `spec.md` für Releases (D3, ADR 0042).
- Ein veröffentlichtes Release in der Oberfläche wieder öffnen (D9).
- Ein eigener Ribbon-Bereich (D6).

## Offen für später

1. **Anbindung an die Pipeline** (`release-workflow/04`): ob „Veröffentlichen …“ den Release-Entwurf startet oder auf ihn wartet, und ob Tag und Commit in die Release-Datei kommen.
2. **Nenner des Fortschritts.** Vorschlag, bis es entschieden ist: Tickets mit `wontfix` und archivierte, nicht erledigte Tickets zählen weder als erledigt noch im Nenner; die Seite zeigt sie als Wort („2 verworfen“). Tickets eines Features mit `Status: sunset` ebenso.
3. **Abgesagt**: ob ein abgesagtes Release in der Oberfläche wieder auf geplant gesetzt werden kann, und ob es in „Veröffentlichen …“ als Ziel erscheint (Vorschlag: nein, es ist nicht offen).
4. **Release am Ticket**: ob Board und Ticketdetails zeigen, in welchem Release ein Ticket steht.

## Tickets

[issues/](issues/)

- [01](issues/01-clickdummy-releases-ansicht.md) Clickdummy der Releases-Ansicht
- [02](issues/02-modell-und-lesen-der-release-dateien.md) Modell und Lesen der Release-Dateien
- [03](issues/03-hauptprozess-liest-beobachtet-und-schreibt-releases.md) Hauptprozess liest, beobachtet und schreibt Releases
- [04](issues/04-releases-ansicht-im-feature-backlog.md) Releases-Ansicht im Feature Backlog
- [05](issues/05-veroeffentlichen-mit-shipped.md) Veröffentlichen mit offenem Umfang und `shipped`
- [06](issues/06-erstes-release-0-1-0.md) Erstes Release 0.1.0 aus `release/spec.md`
