# Vom Konto bis zur laufenden Factory

Auftrag des Nutzers vom 1. Januar 2027, Ergänzung zum Entwurf [Work Backlog Factory](work-backlog-factory.md) · Tickets 37 bis 43 · nichts davon gebaut oder freigegeben

## Auftrag im Wortlaut

> Unser nächstes Ziel ist, dass ich im Work Backlog eine Factory konfigurieren kann. Eine Factory hat local worker und remote-worker, sie hat lokale Agents, eine Factory hat eine Inbox, eine Factory hat einen Orchestrator der Agents und Worker spawnen kann.

> Ich will meine vorhandenen LLM Provider Accounts konfigurieren, mein Projekt aufsetzen, meine Factory aufsetzen (kann auch subfactories haben), und anfangen in einer Haupt-Orchestrator-Session meine Ideen einzukippen die dann immer weiter refined werden bis Tickets für die Factory entstehen. Eine Factory und allgemein Minimap sind dafür da Tickets in Ready for Dev zu bekommen, die Factory am Laufen zu halten, die Review, Abnahme und Merge in Main zu gewährleisten. Ich will ganz einfach einen neuen Chat öffnen, meine Idee eingeben und bis zum Factory Einfang geführt werden. Auf dieser Reise entstehen dabei Dokumente, Epics, Features, Tickets, Artefakte, Designs, Konzepte die in einem PR gebündelt an die Factory übergeben werden. Die Factory meldet sich wenn der PR implementiert und Ready for Review ist.

„Factory Einfang“ lesen wir als Factory-Eingang.

## Problem

Der Entwurf beginnt bei einem Wunsch in der Inbox einer eingerichteten Factory. Wie jemand von den eigenen Konten bis dorthin kommt, steht in mehreren Bereichen und hängt nicht zusammen. Am anderen Ende übergibt der Weg [von der Idee zum Backlog](../../remote-control/specs/idee-bis-pr.md) seinen Draft-PR an den Autopiloten; eine Factory als Empfängerin kennt er nicht.

## Hypothese

Annahme: Hängen Einrichtung, Ideengespräch und Factory in einem Weg zusammen, gibt jemand eine Idee ein und muss bis zur Review nichts von Hand weiterreichen. Sie scheitert, wenn zwischen Chat und fertigem PR weiterhin jemand Aufträge kopieren oder Worker anstoßen muss.

## Ziel

Wer Minimap neu einrichtet, kommt ohne Anleitung von den eigenen Konten bis zur aktiven Factory. Danach reicht ein neuer Chat, um aus einer Idee einen übergebenen Pull Request zu machen und ihn fertig gebaut zur Review zurückzubekommen.

## Der Weg und was dafür fehlt

| Station | Vorhandener Plan | Was fehlt | Ticket |
| --- | --- | --- | --- |
| 1. Konten und Projekt | [Konten](../../mehrere-konten/spec.md), [Projekt einrichten](../../setup-onboarding/spec.md) | Ein durchgehender Weg, der bei der Factory endet | [43](../issues/43-vom-konto-zur-ersten-factory.md) |
| 2. Factory | [Einrichtung](work-backlog-factory-konfiguration.md), [Teamdatei](../issues/13-teamdatei-mit-ort-und-rechten.md) | Lokale und entfernte Worker sowie lokale Agents in einer Konfiguration | [37](../issues/37-factory-im-work-backlog-konfigurieren.md) |
| 3. Idee im neuen Chat | [Idee bis PR](../../remote-control/specs/idee-bis-pr.md), [Projektchat](https://github.com/Luis85/Minimap-Fork/pull/28) | Alles Entstandene in einem PR an den Factory-Eingang | [41](../issues/41-idee-gebuendelt-an-die-factory.md) |
| 4. Arbeit verteilen | [Ablauf](work-backlog-factory-ablauf.md), [Hauptsession](../../sessions/issues/97-hauptsession-orchestriert-weitere-sessions.md) | Der Orchestrator startet Agents und Worker in festen Grenzen; entfernte Worker nehmen selbst vom Stapel | [38](../issues/38-orchestrator-startet-agents-und-worker.md), [39](../issues/39-entfernte-worker-nehmen-vom-stapel.md) |
| 5. Zurück zum Menschen | [Abnahme](work-backlog-factory-ablauf.md#was-du-bei-der-abnahme-siehst), [Mergen und Schließen](../issues/19-mergen-und-schliessen-durch-das-team.md) | Eine Meldung für den ganzen PR, danach Review, Abnahme und Merge | [42](../issues/42-factory-meldet-ready-for-review.md) |
| Ausbau | – | Eine Factory gibt Arbeit an eine eigene Subfactory | [40](../issues/40-subfactories.md) |

## Anforderungen

- **A1** · muss · Im Work Backlog lässt sich eine Factory mit Orchestrator, Inbox, lokalen Agents sowie lokalen und entfernten Workern konfigurieren. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A2** · muss · Der Orchestrator startet Agents und Worker selbst, innerhalb der Grenzen, die der Mensch beim Einrichten bestätigt hat. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A3** · muss · Lokale und entfernte Worker nehmen sich die oberste ausführbare Arbeit selbst. Kein Auftrag wird zweimal vergeben. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A4** · soll · Eine Factory kann Subfactories haben. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A5** · muss · Ein neuer Chat führt von der Idee bis zum Factory-Eingang. Dokumente, Epics, Features, Tickets, Artefakte, Designs und Konzepte kommen gebündelt in einem PR an. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A6** · muss · Die Factory meldet sich, wenn dieser PR implementiert und bereit zur Review ist, und führt ihn über Review und Abnahme bis zum Merge in `main`. · Quelle: Auftrag des Nutzers, 01.01.2027
- **A7** · muss · Konten, Projekt und Factory richtet man in einem durchgehenden Weg ein. · Quelle: Auftrag des Nutzers, 01.01.2027

## Was das am ersten Inkrement ändert

Der Entwurf verschiebt entfernte Worker, mehrere gleichzeitige Worker und verschachtelte Orchestratoren auf später. Der Auftrag nennt alle drei. **Vorschlag:** Die Konfiguration bildet lokale und entfernte Worker von Anfang an ab. Der Betrieb beginnt wie entworfen mit einem lokalen Platz; eine Rolle, die noch nicht laufen kann, steht mit diesem Hinweis in der Vorschau. So muss später niemand seine Factory neu einrichten.

Die Entscheidungen des Entwurfs zu Reihenfolge, Kriterien, Prüfung und Korrektur gelten weiter.

## Reihenfolge

1. Ticket 36 und 37 gemeinsam entwerfen und vom Nutzer durchklicken lassen. Erst danach wird gebaut.
2. Ein lokaler Worker vom Eingang bis zur Abnahme, dazu die Rückmeldung (42).
3. Die Übergabe aus dem neuen Chat (41).
4. Starten durch den Orchestrator (38), danach entfernte Worker (39).
5. Der durchgehende Einrichtungsweg (43). Er kann früher beginnen, sobald 37 entworfen ist.
6. Subfactories (40).

## Abgrenzung

- [Factories in Remote Control](https://github.com/Luis85/Minimap-Fork/pull/43) plant dieselbe Factory am Handy: Tickets schreiben, ordnen und freigeben. Dieser Plan beschreibt die Factory selbst und ihre Einrichtung im Work Backlog. Die Folge einzelner Tickets (dort 541) und die Auswahlregel im [Ablauf](work-backlog-factory-ablauf.md#welcher-einsatz-startet) müssen zusammenpassen.
- Am Rechner und am Handy gilt dieselbe Konfiguration. Den Clickdummy am Handy führt [Ticket 14](../issues/14-clickdummy-factory.md).
- Minimap 0.1.0 geht vor. Nichts aus diesem Plan gehört dazu.
- `src/main/sessions/`, `src/main/terminal/`, `src/main/autopilot/`, `src/main/app/` und `src/main/agents/` ändert gerade der Session-Dienst (Fork #30, #34, #39, #40). Tickets dort erst nach Absprache.

## Offene Entscheidungen

| Nr. | Frage | Empfehlung | Was dagegen spricht | Hält auf |
| --- | --- | --- | --- | --- |
| R1 | Gehören entfernte Worker in die erste Konfiguration? | Ja in die Konfiguration, im Betrieb erst nach dem lokalen Worker | Man sieht etwas, das noch nicht läuft | 37 |
| R2 | Was ist ein entfernter Worker zuerst: eine Cloud-Session oder Minimap auf einem zweiten Rechner? | Die Cloud-Session über den Git-Kanal, so arbeitet das heutige Team | Minimap kann sie nicht selbst starten oder anhalten | 39 |
| R3 | Wer mergt in `main`? | Zuerst der Mensch mit einem Klick, später nach den Regeln aus [F1](factory-am-backlog.md#entscheidungen) | Jeder PR wartet auf den Menschen | 42 |

## Gates

| Gate | Datum | Urteil | Wer | Nächste Prüfung |
| --- | --- | --- | --- | --- |
| Gate | – | offen | – | Nächster Nachweis. |
| G1 | – | offen | – | Der Nutzer bestätigt den Weg in sechs Stationen. |
| G2 | – | offen | – | Ziel an einer echten Idee durchspielen. |
| G3 | – | offen | – | R1 bis R3 entschieden. |
| G4 | – | offen | – | Clickdummy der Konfiguration. |
| G5 | – | offen | – | Start, Anspruch und Rechte entfernter Worker unabhängig geprüft. |
