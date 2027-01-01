# Projektstart am Handy

Stand 01.01.2027 · Remote Control · Entwurf · Profilvorschlag `komplex` wegen der Grenzen zwischen Handy, Session-Dienst und Agenten

**Designarbeit im Fork.** Der Auftrag endet bei einem prüfbaren Konzept. Erst nach ausdrücklicher Freigabe von Konzept und Software-Design kann die Umsetzung geplant werden.

## Problem

Das Projekt ist am Rechner eingerichtet und in Minimap geöffnet. Das iPhone ist gekoppelt. In Safari führt die Projektwahl heute je nach Zustand zur Agentenliste oder zu Sessions. Wer bereits weiß, was zu tun ist, muss den Einstieg in den Chat finden. Wer von gestern weiterarbeiten möchte, muss den Verlauf und offene Pull Requests zusammensuchen.

Grundlage sind der Durchlauf mit dem Beispielprojekt Nordlicht, die Rückmeldungen zum ersten Bildschirm und die [heutige Bedienung](../../../docs/remote-control.md). Der Durchlauf beschreibt einen konkreten Arbeitsbeginn, keine Nutzungsstatistik.

## Hypothese

Ein freies Eingabefeld und ein kurzer Überblick im selben Chat helfen beiden Gruppen. Die Annahme scheitert, wenn jemand für einen eigenen Auftrag erst die Übersicht schließen muss oder den falschen Verlauf desselben Agenten öffnet.

## Ziel

Ab der Projektwahl ist das Eingabefeld ohne weiteren Navigationsschritt erreichbar. Das erste Senden erzeugt genau eine Session mit dem gewählten Agenten. Die Rückkehr in ein vorhandenes Gespräch erzeugt keine neue Session. Im Entwurfsdurchlauf prüfen wir dies für ein neues und ein laufendes Projekt. Ein gemessener Ausgangswert für die Zeit bis zur ersten Nachricht liegt nicht vor.

## Umfang

Zum Entwurf gehören der mobile Projektstart, seine Zustände, die Übergabe an Chats und Pull Requests sowie die Verantwortungen im Kern. Die Kopplung und die Auswahl des Projekts sind Voraussetzungen. Das separate Composer-Konzept bestimmt die Bedienung im Detail. Hier gilt die Randbedingung, dass der ruhende Composer genau eine Zeile belegt.

Änderungen an App, API, Ablage und Berechtigungen, Migrationen, neue Ausführungswege und eine automatische Übergabe an die Entwicklung sind ausgeschlossen.

## Anforderungen

- **A1** · muss · Nach der Projektwahl ist die Eingabe direkt erreichbar. Die Frage „Was möchtest du als Nächstes erledigen?“ braucht darüber keine Beschriftung „Neuer Chat“. · Quelle: Durchlauf des Projektstarts
- **A2** · muss · Beim ersten Öffnen am Tag zeigt Minimap im Chat den letzten Stand, die offenen PRs und einen begründeten nächsten Schritt. Ein eigener Auftrag ist sofort möglich. · Quelle: Rückmeldung zum Tagesüberblick
- **A3** · muss · Der Überblick erzeugt keine leere Session und bindet keinen Agenten. Später bleibt er auf Wunsch erreichbar. · Quelle: Rückmeldung zum Tagesüberblick und [ADR 0066](../../../docs/adr/0066-zielbild-der-session.md)
- **A4** · muss · „Letzte Sessions“ enthält die sichtbaren Chats des Projekts nach letzter Aktivität. Mehrere Chats desselben Agenten bleiben einzeln erreichbar. · Quelle: Auftrag zur gemeinsamen Liste
- **A5** · muss · Ein aktiver PR lässt sich ansehen und gezielt als Bezug für einen Chat übernehmen. Der eigene Text bleibt erhalten. · Quelle: Durchlauf mit Nordlicht
- **A6** · muss · Der ruhende Composer ist einzeilig. Vor dem ersten Senden ist der Agent im Composer wählbar. Ohne Auswahl gilt der Standardagent Minimap. · Quelle: Auftrag und Abgrenzung zum Composer
- **A7** · muss · Jede hier gestartete Session hat genau einen unveränderlichen Owner. Weitere Teilnehmer ändern ihn nicht. · Quelle: Auftrag zum Owner und [ADR 0066](../../../docs/adr/0066-zielbild-der-session.md)
- **A8** · muss · Verlauf, Teilnehmer, Verknüpfungen und Metadaten sind über die Session eindeutig erreichbar. Fortsetzen adressiert genau diese Session. · Quelle: Auftrag zum Session-Modell und [ADR 0067](../../../docs/adr/0067-was-zu-einem-chat-gehoert.md)
- **A9** · muss · Eingaben von Menschen über den Composer und Eingaben von Agenten über CLI und MCP beachten dieselben fachlichen Regeln und die Rechte ihres jeweiligen Aufrufers. · Quelle: Auftrag zu den Eingabewegen
- **A10** · muss · Leere, unvollständige oder gesperrte Daten sind unterscheidbar. Projektwechsel, Rechteentzug und Verbindungsabbruch dürfen weder Daten anderer Projekte zeigen noch Aufträge doppelt auslösen. · Quelle: [Fernzugriff](../../../docs/adr/0053-fernzugriff-vom-handy-im-lokalen-netz.md) und [Session-Lebenszyklus](../../../docs/adr/0066-zielbild-der-session.md)

## Entwurf

Für das Beispiel gilt die [Roadmap „Von unterwegs weiterarbeiten“](../../../docs/ueberblick/roadmap.md#von-unterwegs-weiterarbeiten). Der [bisherige Entwurf zu Agenten-Chats](zielbild/system-design/stand-09/README.md) und die [Vorarbeit zum Composer](zielbild/system-design/stand-06/README.md) sind Referenzen. Dieser Plan beschreibt den Einstieg nach der Projektwahl.

## Entscheidungen

1. Die Tagesnachricht ist Teil des Einstiegs. Sie blockiert weder das Tippen noch die freie Agentenwahl. Betrifft A1 bis A3 und A6.
2. Die Session ist die Identität des Gesprächs. Die Agentenkennung reicht zum Öffnen eines Verlaufs nicht aus. Betrifft A4, A7 und A8.
3. Das Design des Composers wird getrennt bearbeitet. Der Projektstart beschreibt die Übergabe und die sichtbaren Zustände. Betrifft A6 und A9.

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G3 | 2027-01-01 | offen | Produkt | Umfang und Anforderungen dieses Entwurfs abstimmen |
| G4 | 2027-01-01 | offen | Produkt und Design | Ersten Bildschirm mit dem einzeiligen Ruhezustand prüfen |
| G5 | 2027-01-01 | offen | Produkt und Architektur | Datenquellen, Zuständigkeiten und Übergänge prüfen |

Die Zuordnung zu Umsetzungstickets folgt frühestens nach der Freigabe. Kein Gate wird als bestanden oder übersprungen gewertet.
