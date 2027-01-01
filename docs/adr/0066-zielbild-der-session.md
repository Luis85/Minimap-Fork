# Zielbild der Session: ein Chat ist eine Session

Status: angenommen vom Nutzer, 28. Dezember 2026. Der Abschnitt „Entscheidung“ gibt Entscheidungen des Nutzers vom 28. Dezember 2026 wieder (E365 bis E389 im Plan [Zielarchitektur](../../.scratch/architecture/specs/zielarchitektur.md)). „Warum“ und „Verworfen“ stammen aus dem Gespräch mit dem Architekten und dem Code. Ersetzt in ADR 0034 und im Glossar den Satz „Ein Chat ist keine Session“, ändert E41, schärft E34, E50 und E89. Bestätigt ADR 0020 und A8, A24, E26, E72.

**Ausgangslage.** Seit sessions/68 führt ein Register jede Session. Drumherum passt das Bild nicht zusammen:

- Dieselbe Session gibt es in drei Modellen: Eintrag im Register, Zeile der Oberfläche, Stand des Chats.
- Sie entsteht auf fünf Wegen. Schon das Öffnen eines Chats legt eine leere an.
- Das Register führt auch Shells und Einzelläufe wie Commit-Vorschläge.
- „Chat“ heißt im Glossar das Gespräch der Inbox, in der Oberfläche auch die native Session.
- „Beendet“ und „fortsetzbar“ stehen nebeneinander, weil eine Session mit ihrem Prozess endet.
- Fremde Sessions findet Minimap nur durch Abfragen; anmelden können sie sich nicht.

**Entscheidung.**

- **Ein Chat ist genau eine Session (E365).** „Chat“ sagt die Oberfläche, „Session“ der Code. Die Inbox wird Post: Fäden zwischen dem Nutzer und Agenten, geantwortet wird aus der Session des Agenten (E366). Der erste Auftrag eines Fadens startet eine Session des Agenten, weitere Nachrichten gehen in dieselbe; bei mehreren Agenten im Faden hat jeder seine eigene.
- **Feste Kennung, ein Anbieter (E372).** Die Kennung vergibt Minimap; die Kennungen des Anbieters sind eine Eigenschaft. Nach `/clear` bleibt es dieselbe Session. Ein anderer Anbieter ergibt eine neue, verknüpfte Session.
- **Vier Arten: nativ, Terminal, fremd, Cloud.** Nativ und Terminal dürfen beim selben Anbieter wechseln, wenn nichts läuft. Leitplanken und Freigaben des Harness gelten nur nativ; im Terminal greift er nicht ein (E374).
- **Eine Session entsteht mit dem ersten Senden (E367),** wenn sie nativ oder im Terminal läuft. Davor gibt es einen Entwurf ohne Session. Session und Auftrag entstehen zusammen oder gar nicht. Stürzt der Kern dabei ab, bleibt der Chat mit der Nachricht als „unklar“ stehen; der Nutzer entscheidet über erneutes Senden, Minimap sendet nie von selbst noch einmal. Jeder offene Composer hat seinen eigenen Entwurf; er übersteht einen Neustart und bleibt auf dem Gerät.
- **Lauf und Terminal sind eigene Objekte (E368, E369).** Eine Session hat beliebig viele Läufe; ein Lauf kann ohne Session stehen. Eine Shell ist ein Terminal ohne Session.
- **Genau ein Agent, fest (E370).** Ohne Wahl ist es der Standardagent mit der Kennung `minimap`; Erteilungen an `minimap` bleiben. Bestehende Sessions bekommen ihn beim Umzug. Der mitgelieferte Agent bleibt davon getrennt und erbt nichts (E89). Eine fremde Session hat keinen Agenten, bis der Nutzer sie übernimmt. Agenten mit eigenem Profil gibt es nur nativ; im Terminal arbeitet nur der Standardagent, und ein Chat mit eigenem Agenten lässt sich nicht ins Terminal umschalten.
- **Kinder und Nachfolger (E371, E372).** Ein Kind hat eine andere Session beauftragt: Hält der Nutzer die Eltern-Session an, hält es mit an, und es zählt zur Gruppe. Endet ihre Arbeit von selbst, arbeitet es zu Ende. Ein Nachfolger entsteht durch Abzweigen oder Wechsel des Anbieters, lebt für sich und zeigt nur die Herkunft. Eine Routine startet unabhängige Chats.
- **Starter und Agent sind getrennt.** Autopilot, Workflow und Routine stehen als Herkunft am Chat. Sie dürfen starten und anhalten, was sie selbst gestartet haben, solange der Nutzer dort nicht geschrieben hat (Nachtrag). Gearbeitet wird mit den Rechten des Agenten, den Ticket oder Workflow nennt, sonst mit denen von `minimap`.
- **Ein Chat endet nicht von selbst (E374).** Er arbeitet, wartet oder ruht. Archivieren und Löschen nur durch den Nutzer; Minimap vergisst keinen eigenen Chat, bis er ihn löscht. Aufgeräumt werden nur gefundene fremde Sessions. Beim Löschen bleiben Kinder und verlieren nur die Verknüpfung; das Gespräch beim Anbieter löscht Minimap nur, wenn der Nutzer es ausdrücklich mit auswählt.
- **Alle Angemeldeten sehen, einer schreibt (E373).** Fenster und Geräte zählen als der Nutzer, ihre Nachrichten reihen sich ein; er kann immer übernehmen. Ein anderer Aufrufer bekommt `session-busy`.
- **Cloud-Sessions sind ein Verweis.** Der Nutzer legt sie von Hand an, um den Überblick zu behalten: Titel, Adresse, Notiz, Datum, Verknüpfung mit Ticket oder Pull Request, offen oder erledigt. Der Eintrag liegt in seinem Profil beim Projekt, nie in Git. Minimap fragt die Cloud nie ab. Was eine Art kann, steht einmal je Art, nicht als Ausnahme an jeder Stelle; eine Cloud-Session hat keinen Agenten, Lauf, Schreiber und keine Kinder, „erledigt“ ist archiviert. Nur der Mensch legt sie an und ändert sie, Agenten sehen Titel und Art, nicht die Adresse. Nur `https`, geöffnet im Browser des Systems.
- **Fremde Sessions melden sich an (E373).** Ohne Anmeldung sind sie sichtbar und nur lesbar. Der Nutzer lässt ein Programm einmal je Projekt zu; dessen Sessions melden sich über MCP selbst an und beginnen mit Lesen. Übernimmt er eine, bleibt es derselbe Eintrag. Ist das Ende des fremden Programms belegt, geht das sofort; sonst fragt Minimap und übernimmt erst nach seinem Ja.
- **Wörter.** Alle Agenten, die Minimap ausführt, heißen in Oberfläche und Glossar „Agenten“; Programme von außen heißen „Fremde Programme“. „Minimap-Agent“ ist nur noch der Name des mitgelieferten Agenten (E380). Die Art `minimap-agent` im Tor bleibt.
- **Kostengrenze einer Gruppe.** Der Nutzer setzt sie an der Hauptsession (E343). Ist sie erreicht, startet nichts Neues, Laufendes arbeitet zu Ende. Sie ist freiwillig, ohne Vorgabe (E379).

**Verantwortung.** Der Session-Dienst im Kern ist die einzige Stelle, die Sessions anlegt, fortsetzt, anhält, archiviert und löscht. Er vergibt das Schreibrecht und reiht Nachrichten ein. Läufe führt der Harness, Terminals hält die Terminal-Verwaltung; beide melden ihren Zustand an den Dienst. Alle Starts gehen durch das Tor, auch die von Autopilot, Workflows und Handy; dafür haben sie eine eigene Kennung und feste Rechte.

Das Register ist das Gedächtnis des Dienstes: Nur er schreibt hinein, alle lesen daraus. Heute schreiben sieben Dateien unter `src/main` hinein, und sieben Stellen starten Sessions am Tor vorbei.

Der Umbau geht Schritt für Schritt über dem heutigen Code. Eine Regel verhindert neue Umwege, die Liste der alten wird nur kürzer.

**Warum.**

- Ein Wort für eine Sache: Nutzer, Code und Agenten meinen dasselbe Gespräch.
- Eine feste Kennung trägt Tickets, Kinder und Ereignisse über `/clear`, Neustart und Wechsel der Bedienart.
- Entsteht eine Session nur an einer Stelle, lässt sich „nie zwei Schreiber“ dort prüfen statt an fünf.
- Ein Chat, der ruht statt endet, erklärt das Fortsetzen von selbst.
- Ein Standardagent spart überall den Sonderfall „kein Agent“, ohne bestehende Rechte zu ändern.

**Was sich ändert.**

| Bisher | Jetzt |
| --- | --- |
| Glossar: „Ein Chat ist keine Session“; Chats laufen in einer oder mehreren Sessions (ADR 0034, Q1) | Ein Chat ist genau eine Session. Das Gespräch der Inbox heißt Faden. |
| E41: Jeder Lauf ist ein Eintrag im Session-Kern | Nur Sessions stehen dort. Läufe sind ein eigenes Objekt. |
| E89: Sessions ohne Agenten bleiben `minimap` | Die Kennung bleibt, `minimap` ist jetzt selbst ein Agent. |
| E89: Der mitgelieferte Agent hat den Anzeigenamen „Minimap“ | Er heißt „Minimap-Agent“ (E380); die Gruppe heißt „Agenten“. |
| ADR 0020: Anbieterwechsel ergibt eine neue Session | Gilt weiter. |

**Folgen für gespeicherte Daten.**

- Das Register bekommt neue Felder und Wörter. Seit sessions/102 bewahrt es, was es nicht kennt; vorher löschte ein Rückweg solche Einträge. Zwei Grenzen bleiben: `format: 1` und je Ordner eine Liste von Zeilen (sessions/102, 105).
- Entwürfe liegen heute am Eintrag des Chats. Sie ziehen an einen eigenen Platz; der alte Stand bleibt als Sicherung.
- Tickets und Akten nennen Kennungen des Anbieters. Sie werden nicht umgeschrieben; beide Kennungen bleiben auffindbar.
- Einzelläufe im Register werden nicht umgezogen.
- Eine App von vor dem Register liest ihre alten Dateien weiter und kennt nicht, was danach entstand.

**Grenzen.**

- Eine fremde Session sagt selbst, wer sie ist. Minimap gleicht Ordner und Kennung nur ab. Darum beginnt sie mit Lesen, und Stufen bleiben ein Gurt, keine Sicherheitsgrenze (E84).
- Übernimmt der Nutzer eine fremde Session und irrt sich über ihr Ende, schreiben zwei in dasselbe Gespräch. Das ist die eine benannte Ausnahme von A24.
- Wechselt ein Chat ins Terminal, gelten dort die Leitplanken des Harness nicht mehr. Die Oberfläche muss das als Wort zeigen.

**Verworfen.**

- **Ein Chat über mehreren Sessions:** hält das Gespräch über einen Anbieterwechsel, macht aber wieder zwei Begriffe aus einem.
- **Volle Leitplanken im Terminal:** ginge nur über Eingriffe in die Konfiguration fremder Programme (gegen ADR 0028 und A8).
- **Neue Session nach `/clear`:** Tickets, Kinder und das offene Terminal müssten umziehen.
- **Session beim ersten Zeichen:** Leere Sessions blieben, samt Aufräumen.
- **Einzelläufe als versteckte Sessions:** Jede Liste müsste filtern.
- **Der mitgelieferte Agent als Vorgabe:** Erteilungen an `minimap` gingen verloren, und jeder Chat liefe unter einem Agenten, der von sich aus handeln kann.
- **Jede fremde Session einzeln bestätigen; jeder im Ordner darf sich anmelden:** das eine fragt ständig, das andere öffnet jedem Programm die Tür.
- **Alle verknüpften Sessions als Kinder:** Ein Anhalten träfe auch Abzweigungen, die für sich arbeiten.
- **Eine dauerhafte Hauptsession je Agent für alle Fäden:** mischt Gespräche, die nichts miteinander zu tun haben.
- **Eigene Agenten im Terminal mit Warnung; Übernehmen nur als Kopie; der Starter als Agent.**
- **Cloud-Verweise als eigenes Objekt oder im Projekt:** Der Nutzer will eine Liste, und eine Adresse gehört nicht in Git.

Der Schnitt in Schritte steht im [Paket 20](../../.scratch/architecture/pakete/20-session-kern-zielbild.md).

## Nachtrag vom 28.12.2026

Der Nutzer hat acht offene Punkte entschieden (E395 bis E402 im [Plan](../../.scratch/architecture/specs/zielarchitektur.md)). Zwei davon ändern diesen Beschluss:

- **Starter halten auch an,** aber nur Chats, die sie selbst gestartet haben und in die der Nutzer nicht geschrieben hat (E397). Ein Workflow schreibt weiter in einen ausgewählten Chat, nur nach Bestätigung und mit den Rechten des Agenten dieses Chats (E398).
- **Eine zweite Ausnahme von „nie zwei Schreiber“:** Ist ein Chat nach einem Absturz unklar und lässt sich nicht belegen, ob der alte Prozess noch läuft, gibt das Ja des Nutzers ihn frei (E395). Läuft der alte Prozess doch, schreiben kurz zwei. Darum prüft Minimap vorher Prozessnummer und Startzeit, bietet bei einem laufenden Prozess nur das Beenden an und sagt bei der Frage, was das Risiko ist. Außer dem Nutzer kann das niemand bestätigen.

Der Aufbau des Session-Dienstes steht im [Entwurf](../../.scratch/architecture/specs/session-dienst.md).
