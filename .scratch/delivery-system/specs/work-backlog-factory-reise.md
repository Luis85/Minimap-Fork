# Vom Konto bis zur laufenden Factory

Auftrag des Nutzers vom 1. Januar 2027, Ergänzung zum Entwurf [Work Backlog Factory](work-backlog-factory.md) · Tickets 37 bis 47 · nichts davon gebaut oder freigegeben

## Auftrag im Wortlaut

> Unser nächstes Ziel ist, dass ich im Work Backlog eine Factory konfigurieren kann. Eine Factory hat local worker und remote-worker, sie hat lokale Agents, eine Factory hat eine Inbox, eine Factory hat einen Orchestrator der Agents und Worker spawnen kann.

> Ich will meine vorhandenen LLM Provider Accounts konfigurieren, mein Projekt aufsetzen, meine Factory aufsetzen (kann auch subfactories haben), und anfangen in einer Haupt-Orchestrator-Session meine Ideen einzukippen die dann immer weiter refined werden bis Tickets für die Factory entstehen. Eine Factory und allgemein Minimap sind dafür da Tickets in Ready for Dev zu bekommen, die Factory am Laufen zu halten, die Review, Abnahme und Merge in Main zu gewährleisten. Ich will ganz einfach einen neuen Chat öffnen, meine Idee eingeben und bis zum Factory Einfang geführt werden. Auf dieser Reise entstehen dabei Dokumente, Epics, Features, Tickets, Artefakte, Designs, Konzepte die in einem PR gebündelt an die Factory übergeben werden. Die Factory meldet sich wenn der PR implementiert und Ready for Review ist.

„Factory Einfang“ lesen wir als Factory-Eingang.

### Das wichtigste Produktziel

Zweiter Auftrag vom selben Abend. Wo er vom ersten abweicht, gilt er.

> Das wichtigste Produktziel ist, dass ich ein Multifactory-Multiagent System mit lokalen und mit cloud sessions steuern kann. Ich will auf meinem Tablet die Main-Factory für das Backlog aufbauen und konfigurieren. Ich habe 2 weitere Accounts in der Cloud zur Verfügung die auch jeweils eine eigene Factory betreiben. Auf der Tablet Factor laufen keine Worker, hier geschieht nur Produkt-Design und das befüllen und priorisieren des Work Backlogs. Die Sub-Factories setzen das Work Backlpg um, sie melden sich wenn Entscheidungem getroffen werdem müssen. Jede Factory führt ihr eigenes Journal und ist für ihre eigenen Tickets verantwortlich, wie die factory die Tickets umsetzt ist den anderen Factories und dem User egal. Die Factories müssen alle Tools und Mittel zur Verfügung gestellt bekommen, damit wir Minimap in Minimap am Handy umsetzen können. Das ist auch Akzeptanzkriterium für den 1. Release

## Das Zielbild

```mermaid
flowchart TD
  N[Nutzer am Handy oder Tablet] <--> M[Main-Factory auf dem Tablet<br/>Produkt-Design, Backlog, Priorität, ohne Worker]
  M -->|geordnete Tickets und Pakete| S[(Stapel in Git)]
  S -->|nimmt das Oberste| A[Subfactory A<br/>eigenes Cloud-Konto]
  S -->|nimmt das Oberste| B[Subfactory B<br/>eigenes Cloud-Konto]
  A -->|Frage oder bereit zur Review| M
  B -->|Frage oder bereit zur Review| M
```

- **Die Main-Factory** entwirft, füllt das Backlog und ordnet es. Sie startet keine Worker.
- **Eine Subfactory** nimmt sich die oberste freie Arbeit und verantwortet sie bis zur Lieferung. Womit und mit wie vielen Agents sie baut, sieht und regelt niemand von außen.
- **Dazwischen** gibt es nur vier Dinge: Übergabe, Anspruch, Frage und Meldung. Sie laufen über Git, damit Cloud-Sessions ohne Minimap teilnehmen können. Minimap fragt die Cloud dafür nicht ab, [ADR 0066](../../../docs/adr/0066-zielbild-der-session.md) bleibt gültig.
- **Jede Factory** führt ihr eigenes Journal.

Wir lesen „Tablet“ als das Gerät, auf dem Minimap selbst läuft. Das Handy bedient es über Remote Control.

## Problem

Der Entwurf beginnt bei einem Wunsch in der Inbox einer eingerichteten Factory. Wie jemand von den eigenen Konten bis dorthin kommt, steht in mehreren Bereichen und hängt nicht zusammen. Am anderen Ende übergibt der Weg [von der Idee zum Backlog](../../remote-control/specs/idee-bis-pr.md) seinen Draft-PR an den Autopiloten; eine Factory als Empfängerin kennt er nicht.

## Hypothese

Annahme: Hängen Einrichtung, Ideengespräch und Factory in einem Weg zusammen, gibt jemand eine Idee ein und muss bis zur Review nichts von Hand weiterreichen. Sie scheitert, wenn zwischen Chat und fertigem PR weiterhin jemand Aufträge kopieren oder Worker anstoßen muss.

## Ziel

Wer Minimap neu einrichtet, kommt ohne Anleitung von den eigenen Konten bis zur aktiven Factory. Danach reicht ein neuer Chat, um aus einer Idee einen übergebenen Pull Request zu machen und ihn fertig gebaut zur Review zurückzubekommen.

## Der Weg und was dafür fehlt

| Station | Vorhandener Plan | Was fehlt | Ticket |
| --- | --- | --- | --- |
| 1. Main-Factory einrichten | [Einrichtung](work-backlog-factory-konfiguration.md) | Eine Factory ohne Worker mit zwei Subfactories | [37](../issues/37-factory-im-work-backlog-konfigurieren.md) |
| 2. Subfactory verbinden | [Kanal in der Inbox](kanal-in-der-inbox.md) | Feste Übergaben, Anmeldung und Zuständigkeit je Ticket | [44](../issues/44-uebergaben-zwischen-factories.md), [40](../issues/40-subfactories.md) |
| 3. Subfactory ausstatten | [Kit im eigenen Repository](../issues/09-projekt-kit-im-eigenen-repo.md), [Einrichten ohne App](../issues/10-einrichten-und-aktualisieren-ohne-app.md) | Eine frische Cloud-Session kann sofort liefern | [45](../issues/45-subfactory-ausstatten.md) |
| 4. Idee zum übergebenen PR | [Idee bis PR](../../remote-control/specs/idee-bis-pr.md), [Projektchat](https://github.com/Luis85/Minimap-Fork/pull/28) | Alles Entstandene in einem PR, dessen Tickets als Paket auf dem Stapel stehen | [41](../issues/41-idee-gebuendelt-an-die-factory.md) |
| 5. Ordnen | [Factories in Remote Control](https://github.com/Luis85/Minimap-Fork/pull/43) | Tickets schreiben und ordnen am Handy | remote-control/560, workflow-board/101 |
| 6. Entscheiden und abnehmen | [Inbox schreibt in den Kanal](../issues/28-inbox-schreibt-in-den-kanal.md) | Fragen und Meldungen der Subfactories an einer Stelle | [42](../issues/42-factory-meldet-ready-for-review.md) |
| 7. Abnahme | – | Ein echter Durchlauf an Minimap selbst | [46](../issues/46-minimap-in-minimap.md) |
| Später | [Hauptsession](../../sessions/issues/97-hauptsession-orchestriert-weitere-sessions.md) | Worker und Agents innerhalb einer Factory, geführter Weg ab dem Konto | [38](../issues/38-orchestrator-startet-agents-und-worker.md), [39](../issues/39-entfernte-worker-nehmen-vom-stapel.md), [43](../issues/43-vom-konto-zur-ersten-factory.md) |

## Anforderungen

- **A1** · muss · Im Work Backlog lässt sich eine Factory mit Orchestrator, Inbox, lokalen Agents sowie lokalen und entfernten Workern konfigurieren. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A2** · muss · Der Orchestrator startet Agents und Worker selbst, innerhalb der Grenzen, die der Mensch beim Einrichten bestätigt hat. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A3** · muss · Lokale und entfernte Worker nehmen sich die oberste ausführbare Arbeit selbst. Kein Auftrag wird zweimal vergeben. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A4** · muss · Eine Main-Factory ohne Worker führt mehrere Subfactories, jede mit eigenem Konto, lokal oder in der Cloud. · Quelle: Zweiter Auftrag des Nutzers, 01.01.2027
- **A5** · muss · Ein neuer Chat führt von der Idee bis zum Factory-Eingang. Dokumente, Epics, Features, Tickets, Artefakte, Designs und Konzepte kommen gebündelt in einem PR an. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A6** · muss · Die Factory meldet sich, wenn dieser PR implementiert und bereit zur Review ist, und führt ihn über Review und Abnahme bis zum Merge in `main`. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A7** · soll · Konten, Projekt und Factory richtet man in einem durchgehenden Weg ein. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A8** · muss · Jedes Ticket gehört ab dem Anspruch genau einer Factory. Jede Factory führt ihr eigenes Journal; ihre innere Arbeitsweise bleibt ihre Sache. · Quelle: Zweiter Auftrag des Nutzers, 01.01.2027
- **A9** · muss · Braucht eine Subfactory eine Entscheidung, erreicht die Frage den Nutzer am Handy und seine Antwort die Subfactory. · Quelle: Zweiter Auftrag des Nutzers, 01.01.2027
- **A10** · muss · Eine Subfactory bekommt alles, was sie zum Liefern braucht, ohne Handarbeit je Session. · Quelle: Zweiter Auftrag des Nutzers, 01.01.2027
- **A11** · muss · Minimap selbst wird so weiterentwickelt, bedient am Handy. Das ist Abnahmekriterium des 1. Releases. · Quelle: Zweiter Auftrag des Nutzers, 01.01.2027
- **A12** · muss · Eine Factory kennt mehrere Repositorys des Projekts, jedes mit Zweck und eigenem Recht, anfangs nur lesen. · Quelle: Nutzer, 01.01.2027, gemeldet vom Orchestrator
- **A13** · muss · Das heutige System lässt sich vollständig in Minimap bedienen, steuern und verwalten, ohne andere Apps oder Webseiten. · Quelle: Nutzer, 01.01.2027, gemeldet vom Orchestrator

## Was das am ersten Inkrement ändert

Der Entwurf aus Ticket 36 beginnt mit einem lokalen Worker und verschiebt Subfactories. Für das neue Ziel ist es umgekehrt: Die Main-Factory hat keine Worker, die Subfactories bringen ihre eigenen mit. Deshalb braucht der erste Release weder den lokalen Worker-Betrieb noch das Starten durch den Orchestrator (38) noch einzelne entfernte Worker (39).

Die Regeln aus 36 zu Aufnahme, Kriterien mit Quellen, Reihenfolge und Abnahme gelten weiter. Sein Ablauf mit Umsetzung, getrennter Prüfung und einer Korrektur ist ein Vorschlag für das Innere einer Subfactory.

## Reihenfolge

1. Gleichzeitig: Übergaben festlegen (44, mit [25](../issues/25-kanalformat-als-vertrag.md)), Clickdummy der Einrichtung (37, mit 14 und [26](../issues/26-clickdummy-kanal-in-der-inbox.md)) und Ausstattung (45).
2. Den ganzen Ablauf einmal mit den heutigen Mitteln von Hand fahren ([47](../issues/47-durchlauf-zwei-factories.md)). Das zeigt, was den Übergaben fehlt, bevor die Oberfläche entsteht.
3. Kanal in der Inbox lesen, beantworten und je Factory einstellen ([27](../issues/27-inbox-liest-den-kanal.md), [28](../issues/28-inbox-schreibt-in-den-kanal.md), [29](../issues/29-kanal-je-factory-einstellen.md)), dann Subfactories verbinden (40).
4. Tickets am Handy schreiben und ordnen (remote-control/560, workflow-board/101), Übergabe (41), Meldung (42).
5. Abnahme an Minimap selbst (46).

Danach 43, 38 und 39.

## Abgrenzung

- [Factories in Remote Control](https://github.com/Luis85/Minimap-Fork/pull/43) plant dieselbe Factory am Handy: Tickets schreiben, ordnen und freigeben. Dieser Plan beschreibt die Factory selbst und ihre Einrichtung im Work Backlog. Die Folge einzelner Tickets (workflow-board/101) und die Auswahlregel im [Ablauf](work-backlog-factory-ablauf.md#welcher-einsatz-startet) müssen zusammenpassen.
- Am Rechner und am Handy gilt dieselbe Konfiguration. Den Clickdummy am Handy führt [Ticket 14](../issues/14-clickdummy-factory.md).
- Der 1. Release ist nach heutigem Plan Minimap 0.1.0. Mit dem neuen Abnahmekriterium gehören 46 und alles, was es braucht, zu seinem Umfang. Den Release-Plan ändert die Factory Remote Control im Hauptprojekt.
- `src/main/sessions/`, `src/main/terminal/`, `src/main/autopilot/`, `src/main/app/` und `src/main/agents/` ändert gerade der Session-Dienst (Fork #30, #34, #39, #40). Tickets dort erst nach Absprache.

## Entscheidungen

Aus dem zweiten Auftrag, 01.01.2027:

- **R1 · Entfernt von Anfang an:** ja, als Subfactories.
- **R2 · Was entfernt läuft:** Cloud-Sessions mit zwei weiteren Konten, je Konto eine Factory.

Vom Nutzer am 01.01.2027 in der Orchestrator-Session angenommen, vom Orchestrator gemeldet:

- **R3 · Wer mergt in `main`:** die Main-Factory, mit seinem Ja zu jedem Merge in ihrer Session. Subfactories liefern bis zur Meldung und mergen nicht.
- **R5 · Durchlauf:** Der erste Durchlauf mit zwei Cloud-Factories kommt direkt nach dem Merge von #472 ([47](../issues/47-durchlauf-zwei-factories.md)).
- **R6 · Kontonamen:** Die Regel in der Anleitung genügt.

## Offene Entscheidungen

| Nr. | Frage | Empfehlung | Was dagegen spricht | Hält auf |
| --- | --- | --- | --- | --- |
| R4 | Heißt der 1. Release weiter 0.1.0 und wartet auf dieses Ziel? | 0.1.0 wie geplant als Vorabversion fertigstellen, den 1. Release mit diesem Ziel abnehmen | Zwei Veröffentlichungen machen mehr Arbeit als eine | 46, Umfang von 0.1.0 |

## Gates

| Gate | Datum | Urteil | Wer | Nächste Prüfung |
| --- | --- | --- | --- | --- |
| Gate | – | offen | – | Nächster Nachweis. |
| G1 | – | offen | – | Der Nutzer bestätigt den Weg in sechs Stationen. |
| G2 | – | offen | – | Ziel an einer echten Idee durchspielen. |
| G3 | – | offen | – | R1 bis R3 entschieden. |
| G4 | – | offen | – | Clickdummy der Konfiguration. |
| G5 | – | offen | – | Start, Anspruch und Rechte entfernter Worker unabhängig geprüft. |
