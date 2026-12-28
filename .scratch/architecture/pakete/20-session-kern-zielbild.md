# Paket 20: Session-Kern nach dem Zielbild

**Entwurf des Architekten, 28. Dezember 2026.** Grundlage sind die Entscheidungen E365 bis E389. Beginnt nach sessions/79 (E375). Der [ADR 0066](../../../docs/adr/0066-zielbild-der-session.md) ist angenommen; die Tickets stehen unten unter „Tickets“. „Zuerst“ unten ist sessions/102.

## Schnitt

Schnitt des Session-Kerns nach sessions/79. Vorschlag, gelesen an 8a0c4a7485, nichts ausgeführt. Der ADR folgt, sobald der Nutzer dazu Ja sagt; er hängt auch an seinen offenen Antworten.

**Zuerst, noch vor der Auslieferung von #369:** Der Eintrag im Register ist ein strictObject (src/shared/sessions/session-record.ts:13). Steht darin ein Feld oder ein Wort, das eine Fassung nicht kennt, verwirft readSessionRecords die Zeile, und grouped()/flush() in session-register.ts schreibt den Ordner ohne sie zurück. Jeder Schritt unten bringt solche Felder. Wer danach zur Fassung von #369 zurückgeht, verliert beim ersten Speichern diese Einträge. Vorschlag: unlesbare Zeilen beim Schreiben unverändert erhalten und unbekannte Felder mitführen, mit Test. Klein, aber nur wirksam, wenn schon die erste ausgelieferte Fassung es kann.

1. **Ein Prozess: always-on-agents/30.** Ersetzt den eigenen Prozess von `minimap autopilot`. Hängt an /79. Gehört vor den Session-Dienst: Eine „einzige Stelle“ gibt es erst mit einem einzigen Prozess. Daten: keine neue Form.
2. **Session-Dienst.** Anlegen, fortsetzen, benennen, schließen und anhalten an einer Stelle. Ersetzt native.open mit Start, fork, startNewSession und startDirect als eigene Wege; sie werden seine Helfer. Der Teil aus sessions/85 (Umbenennen, Schließen, Fortsetzen) gehört hierher, nicht davor. Hängt an 1. Daten: keine neue Form, aber höchstes Risiko im Verhalten (nie zwei Schreiber).
3. **Entwurf ohne Session (E367).** Zuerst ein eigener Platz für Entwürfe, dann der Composer. Ersetzt die leere Session beim Öffnen. Heute liegt der Entwurf am Eintrag des Chats (`draft` in src/main/ports/native-history.ts). Hängt an 2. Daten: Text kann verloren gehen; Entwürfe leerer Chats umziehen, das Alte als Sicherung lassen.
4. **Ein Modell (sessions/101, 100, 99, in dieser Folge).** Feste Kennung überall, die Zeile nur noch berechnet, Ereignisse aus dem Register. Ersetzt die alten Tabellen unter `links`. Hängt an 2. Daten: Tickets und Akten nennen Kennungen des Anbieters, beide müssen auffindbar bleiben.
5. **Ruhen statt Enden (E374), Art wechseln (E372).** Trennt den Zustand des Chats vom Prozess. Hängt an 4. Daten: neue Wörter im Eintrag, siehe oben.
6. **Lauf und Terminal als eigene Objekte (E368, E369).** Einzelläufe und Shells ziehen aus. Der Schutz aus session-owners.ts und die Prüfung beim Beenden müssen mitgehen. Hängt an 4. Daten: alte Einzelläufe brauchen keinen Umzug, sie sind höchstens 100.
7. **Agent und Kinder (E370, E371).** Hängt an 2, agents-actors-and-personas/76 und der Antwort des Nutzers. Daten: bestehende Sessions bekommen einen Agenten.
8. **Anmelden (E373).** Erst Clients, dann fremde Sessions über MCP, dann Übernehmen. Hängt an 4 und 7. Daten: neue Zulassungen, tragen Rechte.
9. **sessions/82 bis 91 ohne den Teil aus 2**, danach sessions/97.

3 und 4 können nebeneinander laufen, 6 nach 4 neben 5. Den Widerspruch in agents/76 habe ich dem Nutzer vorgelegt, Löschen, Kostengrenze und bestehende Sessions als offen genannt; Antworten stehen aus.

## Dazu aus dem Gespräch über ADR 0066 (28. Dezember)

- **Aufbewahren:** `session-retention.ts` wirft ab 500 beendeten Einträgen die ältesten hinaus. Künftig gilt das nur für gefundene fremde Sessions. Das Tempo mit großer Datei gehört als Messung ins Ticket. Kommt #369 vor diesem Paket nach `main`, rückt dieser Punkt an den Anfang: Sonst verliert Minimap bis dahin Herkunft und Konto alter Sessions.
- **Autopilot:** Nennt ein Ticket einen eigenen Agenten, startet er nativ, nicht im Hintergrund-Terminal (E72). Tickets dazu prüfen.
- **Cloud-Sessions:** kleiner, eigener Schritt nach „Ein Modell“ (4), weil die Liste vorher noch aus der alten Zeile kommt. Braucht sessions/102: Eine Fassung ohne die Art „cloud“ verwirft den Eintrag sonst.
- **Wörter:** „Agenten“ und „Fremde Programme“ in `src/shared/i18n/*/agent-access.ts` und `workflow/prompt-texts.ts`.

## Tickets

Den Aufbau des Dienstes, den Ablauf eines Starts und die Zustände beschreibt der [Entwurf des Session-Dienstes](../specs/session-dienst.md).

Geschnitten am 28. Dezember 2026 am Stand `99c7fabee6`. In Baureihenfolge; ein Ticket beginnt, wenn seine Blocker gebaut sind. Mehr als 20 Tickets sind es, weil jedes in ein bis zwei Tagen baubar sein soll und die riskanten Teile (native Starts, Terminal-Starts, Fortsetzen und Anhalten) getrennt prüfbar bleiben.

| Schritt | Ticket | Titel | Blockiert durch |
| --- | --- | --- | --- |
| zuerst | [sessions/102](../../sessions/issues/102-register-bewahrt-was-es-nicht-kennt.md) | Das Register bewahrt Einträge und Felder, die es nicht kennt | – |
| zuerst | [sessions/103](../../sessions/issues/103-regel-kein-neuer-weg-am-session-dienst-vorbei.md) | Regel: Kein neuer Weg am Session-Dienst vorbei | – |
| zuerst | [sessions/104](../../sessions/issues/104-eigene-chats-bleiben-bis-der-nutzer-sie-loescht.md) | Eigene Chats bleiben, bis der Nutzer sie löscht | sessions/102 |
| 1 | [always-on-agents/30](../../always-on-agents/issues/30-der-autopilot-laeuft-im-kern-minimap-autopilot-startet-ihn-o.md) | Der Autopilot läuft im Kern; `minimap autopilot` startet ihn oder verbindet sich | sessions/73, sessions/74, sessions/79, agenten-zugriff/33, agenten-zugriff/66 |
| 2 | [sessions/105](../../sessions/issues/105-nur-der-session-dienst-schreibt-ins-register.md) | Nur der Session-Dienst schreibt ins Register (`needs-info`) | sessions/79, sessions/102, sessions/103, always-on-agents/30 |
| 2 | [sessions/106](../../sessions/issues/106-native-sessions-entstehen-nur-im-session-dienst.md) | Native Sessions entstehen nur im Session-Dienst | sessions/105 |
| 2 | [sessions/107](../../sessions/issues/107-terminal-sessions-entstehen-nur-im-session-dienst.md) | Terminal-Sessions entstehen nur im Session-Dienst | sessions/106 |
| 2 | [sessions/108](../../sessions/issues/108-fortsetzen-anhalten-und-klaeren-im-session-dienst.md) | Fortsetzen, Anhalten und Klären im Session-Dienst | sessions/107 |
| 2 | [sessions/126](../../sessions/issues/126-umbenennen-archivieren-und-loeschen-im-session-dienst.md) | Umbenennen, Archivieren, Wiederherstellen und Löschen im Session-Dienst | sessions/108 |
| 2 | [sessions/109](../../sessions/issues/109-autopilot-und-workflows-starten-durch-das-tor.md) | Autopilot, Workflows und Inbox starten durch das Tor | sessions/108 |
| 3 | [sessions/110](../../sessions/issues/110-entwuerfe-bekommen-einen-eigenen-platz.md) | Entwürfe bekommen einen eigenen Platz | sessions/105 |
| 3 | [sessions/111](../../sessions/issues/111-session-und-erster-auftrag-entstehen-zusammen.md) | Session und erster Auftrag entstehen zusammen | sessions/106, sessions/110 |
| 3 | [sessions/112](../../sessions/issues/112-der-composer-schreibt-ohne-session.md) | Der Composer schreibt ohne Session | sessions/111 |
| 4 | [sessions/101](../../sessions/issues/101-eine-session-behaelt-nach-clear-ihre-kennung.md) | Eine Session behält nach `/clear` nach außen ihre Kennung | sessions/108 |
| 4 | [sessions/100](../../sessions/issues/100-eine-session-hat-ein-modell.md) | Eine Session hat ein Modell | sessions/101 |
| 4 | [sessions/99](../../sessions/issues/99-alte-ablagen-gehen-im-register-auf.md) | Die alten Ablagen der Sessions gehen im Register auf | sessions/100 |
| 4 | [sessions/113](../../sessions/issues/113-ereignisse-zu-sessions-kommen-aus-dem-register.md) | Ereignisse zu Sessions kommen aus dem Register | sessions/99 |
| 4 | [sessions/114](../../sessions/issues/114-cloud-sessions-als-verweis.md) | Cloud-Sessions als Verweis | sessions/100, sessions/102, sessions/126 |
| 5 | [sessions/115](../../sessions/issues/115-ein-chat-ruht-wenn-sein-prozess-endet.md) | Ein Chat ruht, wenn sein Prozess endet | sessions/113, sessions/126 |
| 5 | [sessions/116](../../sessions/issues/116-die-oberflaeche-sagt-arbeitet-wartet-oder-ruht.md) | Die Oberfläche sagt „arbeitet“, „wartet“ oder „ruht“ (`needs-info`) | sessions/115 |
| 7 | [sessions/120](../../sessions/issues/120-jede-session-hat-genau-einen-agenten.md) | Jede Session hat genau einen Agenten | sessions/108, agents-actors-and-personas/76 |
| 5 | [sessions/117](../../sessions/issues/117-ein-chat-wechselt-zwischen-nativ-und-terminal.md) | Ein Chat wechselt zwischen nativ und Terminal | sessions/115, sessions/120 |
| 6 | [sessions/118](../../sessions/issues/118-laeufe-sind-ein-eigenes-objekt.md) | Läufe sind ein eigenes Objekt | sessions/99 |
| 6 | [sessions/119](../../sessions/issues/119-terminals-ohne-agenten-sind-keine-sessions-mehr.md) | Terminals ohne Agenten sind keine Sessions mehr | sessions/118 |
| 7 | [sessions/121](../../sessions/issues/121-kinder-halten-mit-an-nachfolger-leben-fuer-sich.md) | Kinder halten mit an, Nachfolger leben für sich | sessions/115, sessions/120 |
| 7 | [always-on-agents/36](../../always-on-agents/issues/36-ein-ticket-mit-eigenem-agenten-startet-nativ.md) | Ein Ticket mit eigenem Agenten startet nativ | sessions/109, sessions/120, workflow-board/69, agents-actors-and-personas/77, agents-actors-and-personas/78 |
| 7 | [agent-inbox/72](../../agent-inbox/issues/72-jeder-faden-hat-je-agent-eine-session.md) | Jeder Faden hat je Agent eine Session | agent-inbox/68, sessions/109, sessions/118, sessions/120 |
| 8 | [sessions/122](../../sessions/issues/122-alle-fenster-und-geraete-sehen-einen-chat-einer-schreibt.md) | Alle Fenster und Geräte sehen einen Chat, einer schreibt | sessions/100, sessions/121 |
| 8 | [sessions/123](../../sessions/issues/123-fremde-sessions-melden-sich-an.md) | Fremde Sessions melden sich an | sessions/122, agenten-zugriff/44 |
| 8 | [sessions/124](../../sessions/issues/124-der-nutzer-uebernimmt-eine-fremde-session.md) | Der Nutzer übernimmt eine fremde Session | sessions/123 |

Danach Schritt 9: [sessions/82](../../sessions/issues/82-sessions-lesen-details-einer-nativen-session.md) bis 91 in ihrer Folge, dann [sessions/97](../../sessions/issues/97-hauptsession-orchestriert-weitere-sessions.md). 82 wartet auf 109, 112, 113, 117, 119, 121 und 124, also auf das Ende jedes Strangs. 104, 114, 116, always-on-agents/36 und agent-inbox/72 halten Schritt 9 nicht auf.

E366 und E384 (Inbox als Post, eine Session je Faden) stehen in keinem Schritt oben; agent-inbox/72 ordnet sie Schritt 7 zu.

### Was nebeneinander laufen kann

- Sofort: 102 und 103. Danach 104 neben dem Rest von sessions/76 bis 79 und always-on-agents/30.
- 105 bis 108 gehen nur nacheinander, mit einem Schreiber. Das ist der Engpass. 126 folgt auf 108.
- 110 darf nach 105 neben 106 bis 108 laufen; 111 braucht 106 und 110.
- Nach 108 vier Stränge: 126; 109; 111 und 112; 101, 100, 99, 113. 120 kann neben ihnen laufen, sobald agents-actors-and-personas/76 gebaut ist.
- Nach 100 und 126: 114. Nach 99: 118 und 119 neben 113 und 115; 115 braucht dazu 126.
- Nach 115 und 120: 117 und 121 nebeneinander. 122 bis 124 gehen nacheinander.

### Dateien, die sich Tickets teilen

| Datei | Tickets | Regel |
| --- | --- | --- |
| `src/main/sessions/session-register.ts`, `session-retention.ts` | 102, 104, 105, 126, 99, 101, 113, 115, 118, 119, 120, 121 | nie zwei zugleich in derselben Funktion; 104 vor 105 zusammenführen |
| `src/shared/sessions/session-record.ts` | 102, 104, 105, 106, 109, 111, 126, 114, 115, 118, 119, 120, 121, 122 | jedes Feld in eigener Zeile, mit Test des Rückwegs |
| `src/main/app/catalog-session-commands.ts` | 105, 106, 107, 108, 126, 111, 120 | nacheinander |
| `src/main/ipc/routes/native.ts` | 106, 108, 126, 111, 112, 121, 122 | 111 und 112 nicht neben 122 |
| `src/main/sessions/native-sessions.ts`, `native-conversation.ts` | 106, 108, 126, 110, 111, 115 | 110 ändert nur `saveDraft` |
| `src/main/sessions/session-events.ts` | 105, 101, 113 | nacheinander |
| `src/main/sessions/sessions.ts`, `session-list.ts`, `native-overview.ts` | 105, 100, 101, 114, 115 | nacheinander |
| `src/main/autopilot/start-ticket.ts` | 107, 109, always-on-agents/36 | nacheinander |
| `src/shared/agent-api/operations/manage-sessions.ts`, `read-sessions.ts` | 111, 114, 115, 119, 120, 123 | die Fassung der API hebt die Leitung einmal je Welle |
| `src/shared/sessions/session-access.ts` und `fixtures/session-access/cases.json` | 107, 108, 117, 122 | neue Fälle anhängen, vorhandene nicht ändern |
| Liste der Ausnahmen aus 103 | 105 bis 109, 126, 99, 112 | jedes Ticket streicht nur seine Zeilen |
| Renderer: Stores `native-chat.ts`, `sidebar-chat.ts`, Komponenten der Session-Liste | 111, 112, 114, 116, 117, 121, 122 | nach dem Entwurf des UX Designers eine Folge festlegen |

### Regeln für gespeicherte Daten

- `native-sessions.json` bekommt kein neues Feld und in keiner geschlossenen Liste einen neuen Wert. Die App liest die Datei als Ganzes streng (`decodeNative`): Ein unbekanntes Feld oder Wort macht für eine ältere Fassung alle Chats unlesbar. 102 schützt nur das Register. Neues steht im Register oder in einer eigenen Datei.
- Im Register bleibt unter jedem Ordner eine Liste von Zeilen, und `format` bleibt 1 (Grenzen in 102).
- `docs/breaking-changes.md` ändert jedes Ticket erst zusammen mit seinem Code.
- Jedes Ticket, das ein Feld oder Wort ins Register bringt, prüft den Rückweg gegen die Fassung mit 102.

### Entwurf vor dem Bau

111, 112, 114, 116, 117, 120, 121, 122, 123, 124 und agent-inbox/72 sind sichtbar. Ihr Entwurf kommt vom UX Designer; die Zeile steht in jedem Ticket.

**UX pausiert (Nutzer, 28.12.).** Bis sie weitermacht, gilt für diese Tickets: Unterbau zuerst, die heutigen Wörter und Ansichten bleiben. Braucht ein Ticket eine kleine Änderung an der Oberfläche, nimmt es vorhandene Bausteine und Muster. Braucht es eine neue Ansicht oder ein neues Wort, parkt dieser Teil mit der Frage, der Rest wird gebaut. 116 und agent-inbox/72 rücken ans Ende des Pakets, kein anderes Ticket wartet auf sie.

### Offen

Der Nutzer hat am 28. Dezember acht Fragen beantwortet (E395 bis E402), der Architekt die übrigen; die Antworten stehen in den Tickets. Noch beim Nutzer:

- **Registerdatei nicht beschreibbar (105):** Was gilt dann für neue Starts? Empfehlung: nichts Neues starten, den Grund nennen, Laufendes läuft weiter. Nur 105 hängt davon ab, und mit ihm alles danach.
- **Hält nichts auf:** Übernehmen am Handy (124), Cloud am Handy (114), wo er im Composer den Agenten wählt (120).

Der Entwurf am Handy (E382) braucht ein eigenes Ticket im Bereich `remote-control`; 110 baut nur den Rechner.
