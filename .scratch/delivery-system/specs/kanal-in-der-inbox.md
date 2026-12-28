# Kanal einer Factory in der Inbox

Plan vom 28. Dezember 2026. Er ergänzt [Factory am Backlog](factory-am-backlog.md). Noch nichts gebaut.

## Wunsch

Nutzer, 28.12.2026: „Der Kommunikationskanal des Delivery Systems muss zukünftig voll durch das Inbox feature unterstützt und integriert sein, die Kommunikation mit Sessions ausserhalb Minimap über Git muss weiterhin möglich bleiben. Der Kommunikationskanal je Factory muss in die Inbox integriert und konfigurierbar sein“

## Problem

Das Team redet heute über einen Git-Branch, den nur ein Befehl lesbar macht. Der Nutzer erfährt davon, was ihm die Session „Inbox“ berichtet oder das Dashboard zeigt. Die Inbox in Minimap ist ein eigenes System mit eigenen Dateien und weiß davon nichts.

## Hypothese

Annahme: Steht der Kanal in Minimaps Inbox, liest und beantwortet der Nutzer Fragen des Teams dort, wo er auch seine lokalen Agenten sieht, ohne dass eine Session außerhalb etwas umstellen muss.

## Ziel

Eine Frage des Teams an den Nutzer ist in der Inbox zu sehen und zu beantworten, und die Session außerhalb von Minimap bekommt die Antwort über Git. Heute geht das nur über eine weitere Session. Gemessen im ersten Team damit: Anteil der Fragen, die der Nutzer direkt in der Inbox beantwortet.

## Anforderungen

- **A1** · muss · Jede Factory hat in der Inbox ihren eigenen Kanal, mit Namen und Stand der Verbindung als Wort.
- **A2** · muss · Alle Nachrichten des Kanals stehen in der Inbox: wer, an wen, Art, Zeit und der ganze Faden. Gleiche Nachricht, genau ein Eintrag, auch nach Neustart.
- **A3** · muss · Aus der Inbox schreibt der Nutzer in den Kanal: Frage, Antwort, Info und, wo er darf, Auftrag. Sessions außerhalb lesen das mit dem heutigen Befehl.
- **A4** · muss · Sessions ohne Minimap arbeiten weiter allein mit Git und dem Kanal-Befehl, ob in der Cloud, auf einem anderen Rechner oder bei einem anderen Anbieter. Minimap ist nie Voraussetzung.
- **A5** · muss · Je Factory einstellbar: Repository und Branch, wie oft abgeglichen wird, was dem Nutzer gemeldet wird, und welche Rolle auf diesem Rechner läuft. Der Kanal lässt sich abschalten, ohne etwas zu löschen.
- **A6** · muss · Fragen an den Nutzer stehen in „Braucht dich“, alles andere nicht.
- **A7** · muss · Eine Nachricht aus dem Kanal ist nie eine Freigabe und startet von sich aus nichts. Der Absender gilt als Angabe, weil jeder mit Push-Recht schreiben kann.
- **A8** · muss · Fällt das Netz aus, bleibt alles lesbar. Geschriebenes wartet und geht danach genau einmal hinaus. Nichts wird still überschrieben, nichts mit Gewalt gepusht.
- **A9** · muss · Vor der ersten Nachricht sagt die Inbox, wer mitlesen kann. Bei einem öffentlichen Repository ist das jeder.
- **A10** · soll · Pause, Stand der Rollen und gemeinsame Dokumente sind in der Inbox lesbar.
- **A11** · soll · Eine lokale Session in Minimap nimmt am Kanal teil, ohne den Befehl selbst aufzurufen.

## Was es schon gibt

| Baustein | Heute | Lücke |
| --- | --- | --- |
| Kanal | Ein Branch je Team, eine Datei je Nachricht, Rollen in `kanal.json`, Stand, Pause, Dokumente. Läuft mit Git und Node. | Sein Format steht nur im Skill, nicht als Vertrag, auf den sich ein zweites Programm verlassen kann. |
| Inbox der App | Chats als Dateien unter `.minimap/chats/`, Agenten mit Profil, Zustellung mit Journal, Fragen in „Braucht dich“, ein MCP-Server für andere Programme auf demselben Rechner. | Kennt keine Rollen eines Teams und liest nichts aus Git. |
| Nachrichten über Git ([#388](https://github.com/MichaelKayos/Minimap/pull/388), Entwurf ohne Tickets) | Einzelne, ausdrücklich freigegebene Nachrichten auf einem Branch `messages`. Alles andere bleibt lokal. | Umgekehrter Grundsatz: Ein Team-Kanal teilt alles, was in ihm steht, und hat je Factory einen eigenen Branch. |
| Daten zum Ansehen | `fortschritt --json --alles` gibt den ganzen Kanal zu einem festen Stand aus. | Schreibt nicht. |

## Wege

| Weg | Dafür | Dagegen |
| --- | --- | --- |
| **1. Die Inbox spricht das Format des Kanals** (empfohlen) | Kein Team stellt um, A4 gilt von selbst. Lesen allein ist schon nützlich. | Zwei Formate nebeneinander, dazwischen eine Übersetzung mit Tests auf beiden Seiten. |
| 2. Ein gemeinsames Format für Kanal und Inbox | Ein Format auf Dauer. | Alle laufenden Teams und Sessions müssen umstellen, und die Kennungen der Inbox sind für Menschen im Git kaum lesbar. |
| 3. Alle Sessions sprechen über den MCP-Server der Inbox | Nutzt, was da ist. | Er läuft nur auf demselben Rechner. Cloud-Sessions sind ausgeschlossen, A4 ist verletzt. |

Weg 1, mit einer Bedingung: Lesen und Schreiben eines Branches ohne Arbeitsordner baut die App nur **einmal**, für den Kanal und für #388. Die Freigabe bleibt getrennt: In #388 zählt jede einzelne Nachricht, im Kanal die Entscheidung, in diesen Kanal zu schreiben.

## So passt es zusammen

| Im Kanal | In der Inbox |
| --- | --- |
| Kanal einer Factory | Bereich mit eigenem Namen und eigener Verbindung |
| Rolle | Teilnehmer, gekennzeichnet als „Angabe aus dem Kanal“; kein Agentenprofil, keine Rechte |
| Faden über `zu` | Gespräch |
| `frage` an den Nutzer | Eintrag in „Braucht dich“ |
| `auftrag`, `lieferung`, `antwort`, `info` | Nachricht mit dieser Art, als Wort |
| Lesezeichen einer Rolle | bleibt im Kanal; der Lesestand des Nutzers bleibt lokal |
| `stand`, Pause, Dokumente | lesbar neben den Gesprächen, dieselben Daten wie in der Factory-Ansicht |

## Entscheidungen

- **K1 · Wer schreibt im Namen des Nutzers?** · offen. Empfehlung: Der Nutzer bekommt eine eigene Stimme im Kanal und schreibt aus der Inbox direkt an eine Rolle. Die Session „Inbox“ bleibt als Hilfe: für unterwegs, zum Sortieren und für Teams ohne Minimap. Freigaben zum Mergen, zu Rechten und zu Geld gelten auch dann nur dort, wo sie ausgeführt werden, weil sich ein Absender im Git fälschen lässt.
- **K2 · Weg** · Vorschlag des Product Owners: Weg 1. Er braucht einen ADR im Hauptprojekt, denn Minimap führt `git` nur für Zwecke aus, die ein ADR nennt ([0016](../../../docs/adr/0016-git-nur-fuer-worktrees.md)). Der Solution Architekt und die Session `remote-control` lesen gegen.
- **K3 · Wo steht die Einstellung?** · Vorschlag: Was für das Team gilt (Rollen, Branch, Version), steht weiter in der Teamdatei im Kanal. Was nur diesen Rechner betrifft (Abgleich, Meldungen, eigene Rolle), bleibt lokal in Minimap.

## Schnitt

| Schritt | Ticket | Nutzen für sich | Wo |
| --- | --- | --- | --- |
| 1 | [25](../issues/25-kanalformat-als-vertrag.md) Format des Kanals als Vertrag | Zwei Programme können sich darauf verlassen; hilft auch jedem anderen Werkzeug | Skills |
| 2 | [26](../issues/26-clickdummy-kanal-in-der-inbox.md) Clickdummy Kanal in der Inbox | Der Nutzer sieht Lesen, Schreiben und Einstellen, bevor es jemand baut | Prototyp |
| 3 | [27](../issues/27-inbox-liest-den-kanal.md) Inbox liest den Kanal | Der Nutzer sieht sein Team ohne Umweg | App |
| 4 | [28](../issues/28-inbox-schreibt-in-den-kanal.md) Inbox schreibt in den Kanal | Fragen beantwortet er dort, wo er sie liest | App |
| 5 | [29](../issues/29-kanal-je-factory-einstellen.md) Kanal je Factory einstellen | Mehrere Factories nebeneinander, jede nach Bedarf | App |
| 6 | [30](../issues/30-lokale-session-nimmt-teil.md) Lokale Session nimmt teil | Rollen in Minimap brauchen den Befehl nicht mehr | App |

25 kann nach dem ersten Release beginnen. 26 bis 30 warten auf den Session-Kern und auf #372. 27 kommt vor der [Factory-Ansicht](../issues/16-factory-ansicht-lesen.md), sie nutzt dann dieselbe Verbindung.

## Risiken

- **Zwei Wahrheiten:** Die Inbox darf den Kanal nur zwischenspeichern. Maßgeblich bleibt der Branch.
- **Last:** Der Kanal wächst am Tag um einige Hundert Nachrichten. Lesen in einem Zug ([20](../issues/20-kanal-liest-in-einem-zug.md)) ist Voraussetzung für 27.
- **Fremder Text:** Nachrichten landen in der App. Sie werden wie jede fremde Angabe behandelt, siehe das [Dashboard](../issues/21-inbox-dashboard.md).

## Nicht geprüft

Den Code der Inbox habe ich nur überflogen; der Aufwand für 27 bis 30 ist nicht geschätzt. #388 ist als Entwurf gelesen, nicht mit seinem Autor abgestimmt.
