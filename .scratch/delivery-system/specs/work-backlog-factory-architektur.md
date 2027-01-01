# Software-Design der Work Backlog Factory

[Vom Wunsch zur Abnahme](work-backlog-factory.md) · [Beispieldurchlauf und Gegenproben](work-backlog-factory-ablauf.md)

Entwurf für das erste Inkrement. Die folgenden Verantwortlichkeiten und Schlüssel sind Vorschläge. Der Plan ändert weder ein Datenformat noch einen ausführbaren Workflow.

**Einordnung im Projekt.** Die [bestehende Factory](../../../GLOSSARY.md) ist ein Skill, mit dem ein Delivery Manager einen großen PR in Pakete zerlegt. Die hier beschriebene Work Backlog Factory ist eine Produktfunktion für viele Aufträge. Sie hält je Ticket den passenden PR zusammen. Das Einrichten aktiviert weder den Skill noch das gleichnamige GitHub-Label. Der Factory-Orchestrator führt den Backlog dauerhaft, der bisherige Autopilot startet einen Orchestrator für ein einzelnes Ticket.

## Drei getrennte Aufgaben

1. **Einrichten.** Ein wiederholbarer [Einrichtungsworkflow](../issues/15-workflow-factory-einrichten.md) prüft Projekt, freigegebene Workflow-Fassung, Rollenbindungen, Rechte, Kapazität und konkurrierende Arbeit. Er pausiert für fehlende Freigaben. Gleiche Konfiguration ergibt dieselben Bindungen. Vor dem ersten Auftrag ist kein Modell nötig.
2. **Auswählen.** Der Factory-Orchestrator führt die fachliche Inbox, entscheidet über die Ticketreihenfolge und begründet die Auswahl. Sein Mini-Brain prüft die [festen Vorrangregeln](work-backlog-factory-ablauf.md#welcher-einsatz-startet) als Behavior Tree. Die Prioritäten des Menschen begrenzen seine Wahl. Die Factory hält genau eine Vergabe je freiem Platz fest.
3. **Ausführen.** Jedes aufgenommene Ticket bindet eine Fassung des Ticket-Workflows. Diese legt erlaubte Übergänge, Eingangsdaten, Rolle oder Agent, verwendbare Worker-Vorlage, Nachweise, Rechte und Rückwege fest. Das System stellt den Workspace bereit. Der beauftragte Worker erledigt die Arbeit und hält das Ergebnis im Ticket fest. Der Orchestrator schreibt keinen Produktcode.

Die Einrichtung ist beendet, wenn die Factory betriebsbereit ist. Anschließend kann sie viele Tickets mit eigenen Läufen führen. Ein wartender Lauf blockiert keine anderen Tickets, sobald der bisherige Einsatz sicher ruht.

### Was der Workflow konfiguriert

Im Beispiel wählt der Mensch die Fassung „Vom Wunsch zur Abnahme · 1“. Sie verlangt eine Orchestratorrolle und die Vorlage „Produktarbeit“. Die Factory bindet Mia und genau eine freigegebene Vorlagenrevision. Zwei Schritte dürfen auf dieselbe Vorlage zeigen. Beide teilen sich die Kapazität, haben aber unterschiedliche Rechte.

| Workflow-Schritt | Empfänger | Eingabe | Erlaubte Wirkung und erwartete Rückgabe |
| --- | --- | --- | --- |
| Aufnehmen und einordnen | Benannter Agent · Mia | Berechtigter Eingang, Prioritäten und Bezug | Aufnahme, begründete Reihenfolge, Feedback oder offene Frage. Keine Produktänderung. |
| Umsetzen oder nachbessern | Einsatz der Vorlage „Produktarbeit“ | Ticket, Kriterien, Basisstand, bei Nacharbeit der Befund | Nur im zugeteilten Workspace schreiben, Stand und Belege am Ticket melden. Keine eigenen Worktrees, keine Weitervergabe und kein Push. |
| Prüfen | Neuer Einsatz derselben Vorlage | Eingefrorene Lieferung und Kriterienfassung | Produkt nur lesen, freigegebene Prüfungen in isolierter Kopie ausführen, Urteil und Belege zum Stand melden. |
| Abnehmen oder zurückgeben | Mensch | Zusammengeführtes Ergebnis und Urteil | Lokal entscheiden oder begründete Änderung am selben Auftrag anfordern. |

Ein späterer Workflow kann einen Schritt fest an einen anderen zugelassenen Agenten binden. Fehlt diese Rolle oder die passende Vorlage, nennt die Vorschau den ungedeckten Schritt. Eine spontane Auswahl mit weitergehenden Rechten ist ausgeschlossen.

## Datenmodell und Zuständigkeit

| Gegenstand | Führender Stand und wichtigste Beziehungen |
| --- | --- |
| Projekt und Factory | Projektkennung, Factory-Kennung, aktive Fassung, Zustand, erlaubter Umfang, Platzlimit. Eine aktive lokale Factory je Projekt im ersten Schnitt, auch bei mehreren Fenstern und Worktrees. |
| Konfiguration | Verweis auf den veröffentlichten [Workflow](../../../docs/workflows.md) mit Version und geprüfter Fassung, Orchestrator-Profil, Rollen und Vorlagen samt Revisionen, Grenzen je Schritt. Lokale Erteilungen bleiben beim Rechner. Die Datei selbst erteilt keine Rechte. |
| Prioritäten | Eine vom Menschen gepflegte Rangfolge der Epic-IDs und je Epic der Feature-Schlüssel, mit Revision. `spec.md` des Features liefert seine Epic-Zuordnung. Die Reihenfolge für die Factory wird ausdrücklich übernommen, eine Sortierung auf einem Gerät hat keine Wirkung. |
| Eingang und Auftrag | Factory, Quelle, dauerhafte Nachrichten-ID, Faden, Absender, Art, Bezug, Auftrags-ID, Anforderungsrevision. Ein neuer Wunsch kann erst eine Klärung haben. Mehrere Eingänge können danach denselben Auftrag ergänzen. |
| Ticket und Draft | Das Ticket im Feature führt Kriterien, Spalte, Blockaden und Belege. Die lokale PR-Akte im eigenen Branch führt ID, Basis, Arbeitskopie und den Ticketpfad. Die Factory bindet pro Auftrag genau einen primären Ticketpfad an genau eine lokale PR-ID. Eine externe Nummer ist optional. |
| Lauf und Einsatz | Auftrag, Workflow-Fassung, Lauf-ID, Schritt, Versuch, Agentenprofil mit Revision, Session-ID, Workspace, erwarteter Arbeitsstand, zulässige Aktionen und Schreibgeneration. Ein Lauf hat viele Einsätze, ein Platz höchstens einen aktiven Einsatz. |
| Prüfauftrag | Auftrags-ID, Lieferstand, zugrunde liegende Basis, Kriterienfassung, Umsetzungseinsatz und separater Prüfeinsatz. Die Zahl der begonnenen Korrekturen und die Grenze aus der Workflow-Fassung gelten über alle Sessions dieses Auftrags hinweg. |
| Lieferung und Urteil | Stand der produktrelevanten Dateien, Kriterienfassung, Belegverweise, Umsetzungs- und Prüfeinsatz, Urteil und Grund. Reine Journal- und Prüfvermerke dürfen den geprüften Stand nicht selbst entwerten. |
| Veröffentlichung | Gesonderte Entscheidung mit Mensch, lokaler PR-ID, Ticket, Ziel-Repository, Basis, Branch, geprüftem Dateiumfang und Stand. Ein bestätigter externer PR ergänzt die lokale Akte. Die Entscheidung eines anderen Tickets wird nie übernommen. |

**Daten bleiben an ihrem Ort.** Das Feature Backlog zeigt fachlichen Zuschnitt und Ticketstand. Das Work Backlog zeigt die ausführbare Arbeit mit ihren PRs und dem nächsten Schritt. Beide lesen dieselben Verknüpfungen. Der Rückweg vom Ticket zur PR-Akte ergibt sich aus deren `tickets`-Liste. Es gibt keine erfundene GitHub-Nummer im Ticket. Die Factory kopiert weder Epics noch Ticketstatus in ein zweites Board.

**Lokaler Betrieb.** Der Desktop koordiniert Vergaben für alle Fenster und gekoppelten Geräte des Projekts. Das lokale Projektprofil hält die Aktivierung, Rangfassung, Reservierungen und das Factory-Journal. Gerät und CLI lesen denselben Stand. Nur der Desktop löst automatische Starts aus. Ist er offline, zeigt die Ansicht den letzten bekannten Stand mit Zeitpunkt. Eine Wiederverbindung gleicht offene Arbeit ab.

**Versionswechsel.** Neue Aufträge erhalten die neu aktivierte Fassung. Laufende behalten ihre geprüfte Fassung. Gegen aktuelle Rechte wird vor jedem Schritt erneut geprüft. Bei Entzug hält der betroffene Schritt an. Umstellen eines laufenden Auftrags erfordert eine sichtbare Übergabe mit Zuordnung der alten und neuen Schritte.

## Vom Eingang zum lokalen Paar

```mermaid
sequenceDiagram
  actor M as Mensch
  participant I as Inbox
  participant F as Factory
  participant B as Ticket und PR
  participant W as Workflow
  participant S as Session-Dienst
  M->>I: Wunsch im Factory-Faden
  I-->>F: Eingang mit Nachrichten-ID
  F->>F: Absender, Bezug und Umfang prüfen
  opt Klärung erforderlich
    F->>I: Eine Frage zum Eingang
    I-->>F: Antwort auf dieselbe Frage
  end
  F->>B: Lokales Paar unter Auftrags-ID sichern
  B-->>F: Ticketpfad, PR-ID und Arbeitsstand
  F->>W: Zulässigen Schritt reservieren
  W->>S: Umsetzung mit zugeteiltem Workspace
  S-->>B: Ergebnis und Belege zu Stand E1
  B-->>F: Änderung am Ticket
  F->>W: Nach neuer Auswahl Prüfung von E1
  W->>S: Frischer Prüfeinsatz
  S-->>B: Urteil zu E1
  B-->>F: Urteil und Stand abgleichen
  F->>I: Ein Ergebnis zur Abnahme
```

Der Ablauf zeigt den Erfolgsfall in verkürzter Form. Jede erneute Vergabe durchläuft dieselbe Auswahl. Die Antwort muss die Frage tatsächlich klären. Feedback zu bestehender Arbeit durchläuft keine Neuanlage.

### Anlage mit Wiederanlauf

- **Eingang sichern.** Ein lokaler Koordinator prüft Berechtigung, Absender und Faden. `(Factory, Quelle, Nachrichten-ID)` erkennt Wiederholungen. Dieselbe Kennung mit geändertem Absender oder Inhalt führt zur Klärung. Verschiedene Nachrichten mit gleichem Text sind nicht automatisch derselbe Auftrag. Bei zweifelhaftem Bezug fragt die Factory einmal nach.
- **Vorbereiten.** Für einen klaren neuen Auftrag werden lokale Auftrags-ID, Ticketpfad, PR-ID, Basis, Branch und Worktree gemeinsam reserviert. Die Nummer wird gegen vorhandene Tickets und offene Reservierungen aller beteiligten Arbeitskopien geprüft. Bei Kollision keine Datei überschreiben. Der Zustand „Wird angelegt“ ist noch nicht ausführbar.
- **Zusammenführen.** Ein einziger Schreiber legt Branch und Worktree an, schreibt dort Ticket und PR-Akte, prüft die Verknüpfung und bestätigt das Paar im lokalen Journal. Dateien und Git bilden keine gemeinsame Transaktion. Nach einem Abbruch werden bereits bestätigte Schritte anhand derselben IDs wiedererkannt und nur fehlende Schritte ergänzt. Ein fremder oder widersprüchlicher Stand stoppt die Anlage.
- **Bestand übernehmen.** Bei einem ausdrücklich einbezogenen Ticket ohne Draft legt die Factory nur den fehlenden Draft an. Für ein bereits passendes lokales Paar übernimmt sie die vorhandene Identität. Gemeinsame Alt-PRs mit mehreren Tickets, doppelte Bindungen oder eine laufende fremde Bearbeitung bleiben zur Klärung stehen. Es gibt keine automatische Aufteilung oder Migration.
- **Lokal bleiben.** Es gibt beim Anlegen keinen Push, keinen GitHub-Anspruch und keinen öffentlichen Kanalbeitrag. Bei fehlender lokaler Git-Basis zeigt die Einrichtung die fehlende Voraussetzung. Ohne KI bleiben manuelle Zuordnung, Ticketführung und Übernahme möglich.

## Ticket-Workflow der ersten Fassung

Die Spalte `stage` eines Tickets, sein Triage-Status, die Stufe des PRs und der ausführbare Workflow-Schritt sind verschiedene Größen. Die [Board-Konfiguration](../../../.minimap/workflow.json) liefert die Spalten. Der Workflow validiert ihre Zuordnung bei der Einrichtung. Eine Bewegung der Karte allein ist kein Startrecht.

| Situation | Schritt und zuständige Rolle | Erlaubter Übergang |
| --- | --- | --- |
| Eingang noch unklar | Orchestrator fragt im vorhandenen Faden | Kein Ticket bis zur Klärung. Bei einem vorhandenen Ticket bleibt die Frage an diesem Ticket. |
| `ready` · Paar vollständig | Orchestrator prüft Kriterien, Rang, Blockaden und Platz | Umsetzung reservieren. PR in der passenden lokalen Stufe, in diesem Beispiel `in-development`. |
| `build` · Umsetzung | Worker erhält eigenen Einsatz mit begrenztem Schreibrecht und zugeteiltem Workspace | Belege und Lieferstand sichern, Schreibrecht abgeben, dann `verify`. |
| Fachliche Rückfrage | Direkt beauftragender Orchestrator entscheidet im eigenen Rahmen oder reicht dieselbe Frage weiter | Schritt, Einsatzbezug und Rückkehrpunkt erhalten. Nach Antwort erneut einplanen, nicht sofort losschreiben. |
| `verify` · Prüfung offen | Frischer Einsatz aus derselben Vorlage, getrennte Session und frische Arbeitskopie des Lieferstands | Urteil mit Kriterienbezug. Der Prüfer darf weder Produktänderungen vornehmen noch seine eigene Freigabe erteilen. |
| `verify` · erster fachlicher Befund | Orchestrator plant genau eine Korrektur ein | Dasselbe Ticket und derselbe Draft gehen erneut über die Auswahl in die Umsetzung. Neuer Stand, frische Prüfung. |
| `verify` · erneuter Befund | Orchestrator legt den aktuellen Stand und beide Befunde im selben Faden vor | Auf menschliche Entscheidung warten. Keine weitere automatische Korrektur. Der frei gewordene Platz steht anderen Tickets zur Verfügung. |
| `verify` · Urteil positiv | Orchestrator bündelt Ergebnis und Urteil, PR zur Durchsicht in `in-review` | Warten auf menschliche Abnahme. Ein positives Urteil schließt nichts. |
| Abgenommen oder zurückgegeben | Mensch bestätigt den Stand oder gibt Feedback | Abnahmebeleg lokal sichern oder neue Kriterienfassung einplanen. `closed` erst bei gesondertem gültigem Abschluss. |

**Trennung der Prüfung.** Der konfigurierte Worker bleibt derselbe Agent. Der Umsetzungseinsatz und der Prüfeinsatz haben eigene Kennungen, Aufträge, Verläufe und Workspaces. Der Prüfer erhält Kriterien, Ausgangsbasis, unveränderte Lieferung und Belege, keinen privaten Chat der Umsetzung. Ein separater Ergebniskanal nimmt sein Urteil entgegen. Reicht die Trennung für eine projektspezifische Prüfregel nicht aus, bleibt die Prüfung offen. Ein neues Fenster allein ist kein unabhängiger Prüfer.

### Welches Urteil gilt?

Das Abnahmeangebot verbindet den aktuellen Auftrag mit **Basis, Lieferstand und Kriterienfassung**. Der Prüfeinsatz gibt genau diese Werte mit seinem Urteil zurück. Vor Anzeige und Bestätigung gleicht die Factory die Werte erneut ab.

| Rückgabe oder Ereignis | Wirkung am Ticket |
| --- | --- |
| Passendes positives Urteil mit allen geforderten Belegen | Genau ein Angebot zur Abnahme in der Inbox. Die Entscheidung gilt nur für diesen Stand. |
| Fachlicher Befund | Dasselbe Ticket mit Gegenbeleg erneut einplanen, solange die Grenze es erlaubt. Ein bestätigter Korrekturstart zählt einmal. Danach braucht es eine frische Prüfung. [Beispiel mit E1 und E2](work-backlog-factory-ablauf.md#wenn-p17-einen-fehler-findet) |
| Prüfumgebung fehlt oder Prüfung bricht ab | Prüfung offen mit Grund. Kein fachlicher Befund, keine automatische Änderung am Produkt. Erst nach Klärung erneut prüfen. |
| Kriterien, Basis oder Produktdateien ändern sich während der Prüfung | Altes Urteil im Verlauf erhalten. Offenes Angebot zurückziehen, geänderten Umfang neu bewerten und vor Abnahme erneut prüfen. |
| Doppelte Rückgabe oder verspätete Meldung eines abgelösten Einsatzes | Den vorhandenen Beleg zuordnen oder die Abweichung im Journal vermerken. Keine neue Vergabe, kein weiterer Verbrauch eines Korrekturversuchs. |

Ein Fehler im Prüflauf ist kein Beleg für einen Fehler im Produkt. Der Orchestrator darf weder ein fehlendes Urteil ersetzen noch durch Umbenennen des Auftrags eine weitere Korrekturschleife eröffnen.

## Journal, Ereignisse und Inbox

Die Inbox hält fest, wer wem antworten soll. Das **Factory-Journal** erklärt dauerhaft den Zusammenhang zwischen Absicht, Entscheidung, Auftrag und Wirkung. Das **Laufjournal** führt die Schritte des Workflows. Der [Ereignisstrom](../../../docs/adr/0027-ereignisse-als-typisierter-strom-mit-journal.md) meldet Änderungen. Seine begrenzte Historie eignet sich nicht als einzige Ablage für Entscheidungen.

Ein Factory-Journaleintrag trägt eine laufende Nummer, Zeitpunkt, Akteur, Eingangs- oder Ursachenkennung, Auftragsbezug, Entscheidung, Begründung, Revisionen und Verweise auf betroffene Objekte. Der Originaltext bleibt im berechtigten Faden. Eine spätere Korrektur ergänzt den Verlauf. Ein entfallenes Leserecht verbirgt auch geschützte Inhalte in abgeleiteten Ansichten. Das Projekt erhält über Minimap als Reporting Root Verweise mit Absender, Ziel und Status. Vollständige Ergebnisse gehen an den jeweiligen Auftraggeber.

| Bestehender Anlass im [Katalog](../../../docs/ereignisse.md) | Was die Factory nachliest | Was einen Einsatz rechtfertigt |
| --- | --- | --- |
| `inbox.message-received` | Herkunft, Berechtigung, Adressat, Faden, bereits bearbeitete Nachrichten-ID | Nur ein neuer, an diese Factory gerichteter Auftrag oder Klärungsbedarf. Reine Information braucht keine Antwort. |
| `inbox.message-answered` | Ursprüngliche Frage und die bestätigte Antwort | Nur der Wechsel von offen zu beantwortet darf den wartenden Schritt wieder einplanen. Ein zweites Eingangssignal bewirkt nichts. |
| `ticket.created`, `ticket.changed`, `ticket.moved`, `ticket.review-changed` | Aktueller Ticketstand, Auftrag, Kriterienfassung und belegtes Urteil | Nur ein zulässiger neuer Übergang. Der eigene Journal- oder Ticketvermerk allein löst keinen Folgeprompt aus. |
| `workflow.run-started`, `workflow.run-waiting`, `workflow.run-resumed`, `workflow.run-ended` | Laufjournal, bestätigter Schritt, Ergebnis und Schreiber | Platz nur nach eindeutigem Übergang freigeben. Ein beendeter Prozess ist kein positives Prüfurteil. |

Rangänderungen, Pause und Übernahme sind autorisierte Befehle. Nach dem Speichern stoßen sie eine Neubewertung an. Ereignisse melden Fakten. Sie übertragen keine Rechte. Für den ersten Schnitt genügen eine lokale Auswahl und der vorhandene Ereignisstrom, ergänzt um einen Abgleich beim Start und nach Lücken. Neue Ereignisnamen wären ein eigener Vertrag.

### Schutz vor Prompt-Pingpong und Doppelstarts

1. Der Koordinator bündelt gleichzeitige Änderungen je Projekt. Das Mini-Brain vergleicht den letzten bestätigten Stand mit offenen Handlungen. Ein Lesebeleg, ein Reporting-Verweis oder ein unveränderter Wartezustand beendet den Durchlauf ohne Modell.
2. Eine Frage hat eine ID, einen offenen Empfänger und genau einen bestätigten Abschluss. Weitergabe ersetzt den Empfänger. Eine fachliche Antwort und eine geschützte Freigabe sind unterschiedliche Handlungen. Keine Kette automatischer Empfangsbestätigungen.
3. Vor dem Start werden Platz, Ticket und Schritt gemeinsam reserviert. Der Schlüssel besteht aus Auftrag, Workflow-Fassung, Schritt, Eingangsrevision und Versuch. Ein neuer Versuch braucht einen dokumentierten Grund. Erneute Zustellung verwendet den vorhandenen Versuch.
4. Eine unbestätigte Startanfrage wird mit Laufjournal und Session-Dienst abgeglichen. Der vorhandene Startbefehl ist nicht idempotent. Bleibt der Ausgang unklar, hält die Factory den Platz und zeigt „Start klären“. Ein Timeout allein startet keinen zweiten Lauf.
5. Bei Pause bleiben Eingänge erhalten. Vor einer Übernahme müssen die bisherige Session und ihr Schreibrecht sicher ruhen. Eine neue Schreibgeneration verhindert die Übernahme verspäteter Ergebnisse. Entzug am Dateisystem oder beim Anbieter muss nachweisbar sein. Andernfalls wartet die Übergabe auf manuelle Bestätigung des Stillstands.
6. Nach einem abgelaufenen Ereigniscursor gleicht die Factory die offene Inbox, lokale Paare, Rangfassung, Platzreservierungen und Läufe ab. Sie aktualisiert die Sicht aus den führenden Daten. Das Abspielen des Journals darf keine Schreibaktion wiederholen.

## Anschluss an Minimap

| Anknüpfung | Grenze des Entwurfs |
| --- | --- |
| [Ein Schreiber je Inbox](../../../docs/adr/0020-ein-koordinator-je-agent-inbox.md) und [Kanal der Factory](kanal-in-der-inbox.md) | Der lokale Faden ist der direkte Eingang. Die Projekt-Inbox kann darauf verweisen. Ein optionaler Git-Kanal bleibt eine eigene Quelle. Abgleich allein führt zu keiner Zustellung an Agenten. Ein Name im Kanal bestätigt weder eine menschliche Priorisierung noch eine Freigabe. |
| [Board-Befehle](../../../src/shared/agent-api/operations/work-with-the-board.ts) und [Workflows](../../../src/shared/agent-api/operations/start-a-workflow.ts) | `board.create-ticket` und `workflows.start` sind beide als nicht idempotent markiert. Erneutes Senden kann weitere Objekte erzeugen. Die koordinierte Aufnahme, die Vergabesicherung und der Wiederanlauf brauchen eigene Prüfungen. CLI und MCP benutzen dieselben Regeln wie die Oberfläche. |
| [Lokaler PR und Ticketbezug](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md) und [Verknüpfungsoperation auf dem neueren main](https://github.com/Luis85/Minimap-Fork/blob/5f8ed821fbaf62ca3f208942c52aea1c999fe02a/src/shared/plugins/pull-requests/operations.ts) | Das vorhandene Modell erlaubt mehrere Tickets je PR. Die 1:1-Regel gilt nur für neue Factory-Aufträge. `pull-requests.link-tickets` verknüpft bestehende Datensätze. Es ist kein Befehl für eine vollständige Neuanlage. |
| [Session-Zielbild](../../../docs/adr/0066-zielbild-der-session.md), [PR 30](https://github.com/Luis85/Minimap-Fork/pull/30) und [PR 28](https://github.com/Luis85/Minimap-Fork/pull/28) | Minimap bleibt projektweiter Ansprechpartner. Der Factory-Orchestrator beauftragt, der Ticket-Workflow startet über den Session-Dienst. Dieser führt das Register. Der Worker bleibt Owner seines Chats. Hat der Mensch im Worker-Chat geschrieben, darf der Workflow ihn nicht mehr selbst anhalten. Die Vergabe wartet auf eine sichere Übergabe. |
| [Arbeitsstände](../../../docs/adr/0032-arbeitsstaende-und-worktrees.md), [bestätigter Git-Baum](../../../docs/adr/0023-bestaetigter-commit.md) und [PR-Plattform](../../../docs/adr/0058-pull-requests-ueber-eine-plattform.md) | Eine Lieferung ist ein prüfbarer lokaler Stand. Das Einrichten erteilt keine pauschale Commit- oder Push-Freigabe. Veröffentlichung nutzt den vorhandenen Weg mit bestätigtem Konto, Ziel und Inhalt. Auch spätere Änderungen an einem veröffentlichten Draft bleiben bis zur jeweiligen Übertragung lokal. |
| [Ein Rechner je PR](../../../docs/adr/0052-ein-rechner-beansprucht-einen-pull-request.md) und [F4 zur Pause des Autopiloten](factory-am-backlog.md) | Der erste Schnitt ist lokal. Er ersetzt keinen Anspruch für mehrere Rechner. Bei einem fremden Anspruch oder konkurrierender Arbeit wartet die Factory. Ein veröffentlichter Draft wird nicht automatisch einem Autopiloten übergeben. |

## Vor dem Bau nachweisen

- **Bestand und Rechte.** Wie reserviert der lokale Koordinator Ticketpfade über Worktrees hinweg? Wie erkennt er ein vorhandenes Paar und sperrt unvollständige Anlagen für andere Starter?
- **Übergabe.** Wie wird ein Schreibrecht je unterstütztem Anbieter tatsächlich beendet? Bis zum Nachweis startet keine zweite schreibende Session.
- **Prüfstand.** Wie bleiben Produktänderung und Kriterien unter demselben Prüfbezug überprüfbar, auch wenn Belege anschließend ins Ticket geschrieben werden?
- **Veröffentlichung.** Die Vorschau muss die tatsächlich übertragenen Commits und Dateien zeigen. Private Journalinhalte und fremde Aufträge dürfen nicht mitgehen. Nach unklarer Netzantwort erst den vorhandenen Draft suchen, bevor ein weiterer Versuch zugelassen wird.

Der [Probelauf eines echten Teams](../issues/05-probelauf-mit-echten-sessions.md) bleibt ein eigener Auftrag. Die Beispiele hier beschreiben erwartetes Verhalten.
