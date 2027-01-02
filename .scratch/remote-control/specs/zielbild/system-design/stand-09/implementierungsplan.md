# Agentenzentrierte Chats für Remote Control Mobile

[Stand 09](README.md) · [Entscheidungen](entscheidungen.md) · [Abnahme](abnahme.md) · [Umsetzungscheck 525](bereitschaft.md)

## Problem

Bei vielen parallelen Gesprächen muss man die Stelle im Baum kennen, obwohl man weiß, mit wem man sprechen möchte. Beim Wechsel zwischen Gruppengespräch und Hauptchat ist das Schreibziel leicht zu verwechseln.

## Hypothese

Eine Zeile pro Agent, eine sichtbare Zuständigkeit und getrennte Entwürfe helfen, die offene Frage schneller zu finden und im richtigen Gespräch zu antworten.

## Ziel

Im Projekt finde ich Mia, beantworte ihre Frage im Hauptchat und starte unabhängig davon ein neues Thema. Bei gemeinsamen Gesprächen weiß ich vor dem Senden, wer antwortet. Abgeschlossene Gespräche bleiben auffindbar.

**Stand** · Umsetzungsvorschlag für [upstream/main · 61919af35c](https://github.com/MichaelKayos/Minimap/tree/61919af35c4e608e2f6432f796dc6d7093292ae4). Die Dateien in diesem Draft dienen zur Planung. Für den Umbau einen aktuellen Integrationsstand verwenden. Der ältere Konzeptbranch ist keine Codebasis für die App.

## Bestehende Arbeit einordnen

| Vorhandene Arbeit | Konsequenz für Stand 09 |
| --- | --- |
| [29](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/29-hauptchat.md) · Hauptchat je Projekt | Als Vorschlag je Projekt und stabilem Agenten einen Hauptchat führen. Den bisherigen Projektchat bei eindeutiger Zuordnung übernehmen. Ohne eindeutige Zuordnung über die Hierarchie erreichbar lassen. Keine Verläufe kopieren. |
| [268](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/268-chatpartner-im-neuen-chat-waehlen.md), [282](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/282-bild-des-agenten-vor-jeder-session.md) | Agentenwahl und Bilder als gemeinsame Bausteine nutzen. Ein Anbieter ist keine Agentenidentität. |
| [332](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/332-chats-nach-agenten.md), [325](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/325-backlog-ansicht-features.md) | Der Wechsel zwischen Sessions und Agenten bleibt. Für die App den vorhandenen Umschalter aus dem Backlog prüfen. Das Baumsymbol ist die Demo-Variante. Eine Agentenzeile öffnet die Detailansicht. Eine gemeinsame Session erscheint bei jedem Beteiligten mit derselben Kennung. Das weicht von den aufklappbaren, disjunkten Gruppen in 332 ab. |
| [333](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/333-gruppenchat-am-handy.md), [ADR 0066](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/docs/adr/0066-zielbild-der-session.md) | Eine gemeinsame Unterhaltung ist in mehreren Listen auffindbar. Die Zuständigkeit liegt bei einem Agenten. Die früher vorgesehenen separaten Gruppenzeilen und das Antwortverhalten ohne Ansprache vor dem Bau abgleichen. Keine parallele Implementierung des Gruppenmodells. |
| [294](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/294-ungelesene-sessions-hervorheben.md), [248](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/.scratch/remote-control/issues/248-mindmap-behaelt-beendete-und-archivierte-sessions.md) | Lesestatus und Archivbezüge weiterverwenden. Eine offene Frage ist unabhängig vom Lesestatus. Das Archiv bekommt einen eigenen lesenden Zugriff. |

## Anforderungen

- **A1** Je sichtbarem Agenten eine stabile Identität mit Name, Rolle, Bild und Profil. Suche und Hierarchie bleiben erreichbar. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A2** Die Vorschau zeigt die jüngste offene Frage, sonst die letzte Aktivität über eigene und geteilte Gespräche. Ein Gespräch zählt projektweit nur einmal. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A3** Hauptchat und zeitlich sortierte Session-Liste teilen eine Ansicht. Mitgliederbilder und Ziel des Composers sind eindeutig. Antworten lassen die Übersicht offen. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A4** Ein Koordinator antwortet standardmäßig. Explizite Adressierung, Mitgliedschaft, Autor und Leserechte sind getrennt. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A5** Frischer Verlauf erst beim ersten Senden, getrennte Entwürfe, automatisch benanntes Thema und bedarfsgerecht geladenes Wissen. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A6** Abschließen archiviert einmalig. Suche, Herkunft und Beziehungen bleiben erhalten. Der Hauptchat bleibt aktiv. · muss · Quelle: [Stand 09](entscheidungen.md)
- **A7** Bestehende Navigation, Barrierefreiheit, Rechte, Offline-Verhalten und Rückwärtskompatibilität sind nachgewiesen. · muss · Quelle: [Stand 09](entscheidungen.md)

## Lieferfolge

Alle Tickets starten in der Triage. Die Blocker bilden die interne Reihenfolge ab. Die externen Voraussetzungen aus Ticket 525 gelten zusätzlich.

| Reihenfolge | Ticket | Anforderungen | Wartet auf |
| --- | --- | --- | --- |
| 1 | [525 · Verträge für Hauptchat und gemeinsame Gespräche abgleichen](../../../../issues/525-abgleich.md) | A1, A3, A4, A7 | – |
| 2 | [526 · Agenten und Gesprächsziele für das Handy auflösen](../../../../issues/526-zuordnung.md) | A1, A2, A3, A7 | 525 |
| 3 | [518 · Die wichtigste Frage je Agent auf dem Handy finden](../../../../issues/518-liste.md) | A1, A2, A7 | 526 |
| 4 | [519 · Im Hauptchat schreiben und die Übersicht behalten](../../../../issues/519-hauptchat.md) | A3, A7 | 518 |
| 5 | [520 · Mit einem Agenten eine unabhängige Session beginnen](../../../../issues/520-neustart.md) | A3, A5, A7 | 519 |
| 6 | [521 · Projektwissen für frische Chats gezielt nachladen](../../../../issues/521-wissen.md) | A5, A7 | 520 |
| 7 | [522 · Im gemeinsamen Verlauf gezielt antworten lassen](../../../../issues/522-gruppen.md) | A2, A4, A7 | 519 |
| 8 | [523 · Abgeschlossene Gespräche archivieren und wiederfinden](../../../../issues/523-archiv.md) | A6, A7 | 519 |
| 9 | [524 · Den mobilen Weg mit zwei Agenten auf echten Daten prüfen](../../../../issues/524-abnahme.md) | A1, A2, A3, A4, A5, A6, A7 | 521, 522, 523 |

**Erster nutzbarer Schnitt** · Nach dem Architekturabgleich zunächst Agenten lesen, Mia öffnen, im vorhandenen Hauptchat antworten und zurück in die unveränderte Baumansicht wechseln. Danach frische Einzelgespräche und Wissensabruf. Gruppen und Archiv lassen sich nach dem gemeinsamen Datenvertrag getrennt bauen. Keine Teilfunktion freischalten, deren Rechte oder Zielauflösung noch fehlen.

## Daten und Zuständigkeit

1. **Kern** · Der Session-Dienst bleibt einziger Schreiber gemäß ADR 0066. Ein Hauptchat ist eine Zuordnung im Projekt. Die Laufzeitbeziehung zwischen Eltern und Kindern ist davon unabhängig. Kein automatischer Wechsel zu einem anderen Agenten bei fehlender Zuordnung.
2. **Gruppen** · Vorschlag für die Architekturprüfung ist ein gemeinsamer Inbox-Faden mit eigener Kennung und genau einem Koordinator. Die Ausführung pro Agent behält ihre eigene Session. Die UI zeigt den Faden einmal je Agent. Zustellung, Lesestatus und Zählung verwenden die gemeinsame Gesprächskennung. Der Begriff „Session“ im Prototyp legt kein neues Speichermodell fest.
3. **Transport** · [RemoteRow](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/remote/index.ts) enthält bereits unter anderem asks, gist, unread, origins und quietMs. Agentenzuordnung, Hauptchat und Teilnehmer fehlen dort. Ein optionaler, versionierter Lesezugriff soll sichtbare Agenten, Gesprächsart, stabile Zielkennung, Verantwortliche, Teilnehmer, erlaubte Vorschau und Rechte liefern. Keine Vollverläufe in der Liste. Für ältere Gegenstellen bleibt der Baum nutzbar.
4. **Mobil** · [SessionList](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/renderer/src/phone/components/sessions/SessionList.vue) behält Projektwahl und Baumzustand. Die zusätzliche Ansicht verwendet dieselben Zeilen, Statuswörter und Navigation. [SessionDock](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/renderer/src/phone/components/sessions/SessionDock.vue) entscheidet weiter über Schreiben, Freigabe und Nur-Lesen. Entwürfe nach Projekt, Agent und Ziel einschließlich „neu“ isolieren.
5. **Archiv** · [visible](https://github.com/MichaelKayos/Minimap/blob/61919af35c4e608e2f6432f796dc6d7093292ae4/src/shared/remote/rows.ts) schließt archivierte und beendete Sessions heute aus. Diesen Filter für die aktive Liste beibehalten. Der ausdrückliche Nutzerbefehl „Session abschließen“ archiviert gemäß E374. Ein beendeter Prozess genügt nicht. Archiv und Suche getrennt, seitenweise und mit denselben Projekt- und Leserechten abfragen. Keine globale Lockerung des Filters.

## Vor der Umsetzung und Freigabe

- **Abgleich offen.** Vor dem Bau die Voraussetzungen aus 332 einschließlich Architekturumbau, #395, 268, 325 und dem gemeinsamen iPhone-Durchlauf prüfen. Die Unterschiede zu 29, 332 und 333 festhalten und den Gruppenvertrag bestätigen. Vorhandene Tickets bleiben unverändert.
- **Erster Schnitt offen.** Datentest mit alter und neuer Gegenstelle, zwei Projekten, verweigertem Zugriff und einem echten Hauptchat. Keine neuen Wege am Session-Dienst vorbei.
- **Produktabnahme offen.** [Prüfwege](abnahme.md) an der integrierten App durchlaufen, Belege je Ticket hinterlegen. Die lokalen Screenshots belegen nur den Entwurf.
- **Rückweg** · Agentenansicht bei inkompatiblen Daten ausblenden und über die bisherige Session-Liste arbeiten. Bestehende Kennungen, Entwürfe und Archive erhalten. Neue Schreibaktionen vor Rücknahme stoppen und laufende Zustellungen klären.

## Gates

| Gate | Datum | Urteil | Wer | Nächster Nachweis |
| --- | --- | --- | --- | --- |
| G1 | – | offen | – | Problem im bisherigen Baum prüfen |
| G2 | – | offen | – | Ziel und Vergleich festlegen |
| G3 | – | offen | – | Anforderungen mit 332 und 333 abgleichen |
| G4 | – | offen | – | iPhone-Durchlauf zu Stand 09 |
| G5 | – | offen | – | Gruppenvertrag und Schreibrechte prüfen |
| G6 | – | offen | – | Ticketreife und Abhängigkeiten bestätigen |
| G7 | – | offen | – | Implementierungscommit und CI |
| G8 | – | offen | – | Abnahmekriterien mit Belegen |
| G9 | – | offen | – | Qualitätsprüfung und Rückweg |
| G10 | – | offen | – | Freigabe der Auslieferung |
| G11 | – | offen | – | Vergleich mit der bisherigen Ansicht |

## Wirkung

Den gleichen Auftrag in der Baumansicht und über Mia testen. Zeit bis zur richtigen Antwort, Anzahl der Rücksprünge und Fehlzustellungen je Durchlauf erfassen. Der neue Weg soll bei der Suche schneller sein und keine Nachricht an ein falsches Ziel senden. Ergebnisse nach dem Pilotversuch ergänzen.
