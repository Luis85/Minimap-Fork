# Freigabe: Der mitgelieferte Agent antwortet im Composer

Geprüfter Commit: `683a70344` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteil:** Produkt nicht frei · UX nicht frei · Architektur nicht frei. Das Paket ist **nicht frei**.

## Produkt: nicht frei

Der Agent löst das Grundproblem (eigene Identität, Antwort im Chat mit und ohne Modell), seit den beiden Merges ist an seinem Code aber nichts behoben: AGENT-1 bis AGENT-15 sind an 683a70344 offen. Fünf davon halten auf: dauerhafter Ausfall nach gewöhnlicher Nutzung (AGENT-1), zwei Antwortende unter einer Adresse (AGENT-2), Notstopp ohne Wirkung auf ihn (AGENT-3), ungewollte Starts fremder Agenten (AGENT-4) und Arbeit im falschen Ordner gegen E250 (AGENT-6). Neu gefunden: Die erste Nachricht hinterlässt eine unversionierte Datei, wegen der Minimap den Hauptordner nicht mehr vorspult.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Paket das Problem aus dem Plan (Agent mit eigener Identität, A16; Zugriff über das Tor, A22)? | ja | Eigene Kennung `assistant` (src/shared/agent-profiles/shipped-agent.ts:11), Mini-Brain als Baum (src/shared/agents/shipped.ts:16-72), Aufruf des Tors als `minimap-agent` (src/main/app/minimap-agents-parts.ts:62-71). Sechs Testdateien, 63 Tests grün (runtime, tick, model, minimap-agents-parts, agent-chats, InboxShippedAgent). A6 und A17 (Weg durch den Harness) sind offen und Ticket 78 zugeordnet. |
| 2. Für sich nutzbar, auch ohne die späteren Meilensteine | nein | Eigene Probe über agentBench: 30 Chats mit Antworten zu 4000 Zeichen, bei Nachricht 167 Status `journal-unavailable`, nach Neustart unverändert (Journal 2.097.277 Zeichen). In der App gibt es keinen Rückweg (AGENT-1). |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen (keine Hooks, keine fremde Konfiguration) | ja | src/shared/cli-calls/claude-runs.ts:77-106: `--setting-sources` leer, `disableAllHooks` true, `--strict-mcp-config`; Server und Token gehen nur als Argument und Umgebungsvariable an den einzelnen Lauf. `capabilityProfile: 'read-only'` in src/main/agents/thought.ts. Der Diff schreibt keine Datei eines Anbieters. |
| 4. Vorsichtig mit laufender Arbeit | nein | Ein Schreiber je Session ist über `ownership.reserve` gewahrt (Test „schreibt nie in eine Session, die ein anderer hält“ grün). Der Notstopp erreicht den laufenden Gedanken aber nicht: src/main/agent-inbox/delivery-controls.ts:57-71 bricht nur `turns` der Zustellung ab, die Laufzeit hört allein auf den Abbruch beim Beenden der App (src/main/agents/runtime.ts:109, dispose). Nach einem Schreibfehler geht eine fertige Antwort verloren (AGENT-11). |
| 5. Ruhig: nichts drängt sich auf, keine unerwarteten Kosten oder Starts | nein | Dass eine Nachricht an den Agenten Kontingent kostet, ist entschieden (E247). Eigene Proben zeigen darüber hinaus: Notiz an builder und assistant sendet `expectsResponse` true, an builder allein false (AGENT-4); Projektprofil `assistant` vorhanden, der mitgelieferte denkt trotzdem, 1 Turn (AGENT-2); nach dem Schließen der Umgebung startet ein zweiter Turn (AGENT-7); 30 offene Chats ergeben 30 gleichzeitige Turns (AGENT-13). |
| 6. Status auch als Wort | ja | src/shared/i18n/de/inboxProfile.ts, `minimapAgent.status`: Wartet, Denkt, Big-Brain ausgefallen, Antwort nicht zugestellt, Verhalten fehlerhaft, Nicht aktiviert, Journal nicht verfügbar; gezeigt in InboxDirectory.vue und InboxAgentDetail.vue, Fehlergrund über `agentStatusText`. InboxShippedAgent.test.ts grün. Am Code und Komponententest belegt, nicht in der laufenden App. |
| 7. Brechende Änderungen in docs/breaking-changes.md | nein | Der Eintrag steht in Zeile 31, sagt aber „Dann gilt das Profil wie bisher, und der mitgelieferte Agent ruht“ und „keiner nötig, es kommt nur etwas hinzu“. Beides trifft nicht zu, solange AGENT-2 und AGENT-4 offen sind: Ein bestehendes Profil `assistant` startet neu bei jeder schlichten Notiz. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | nein | Kriterien in 71 und 22 sind nicht abgehakt, Live-Prüfung und Aktivierung (77) sind als offen genannt. Es fehlt: Pause und Notstopp gelten nicht (Suche in den Tickets 71, 76, 77, 78 ohne Treffer). Veraltet ist der Kommentar in 71 „Offen bis agenten-zugriff/22 … Bis dahin antwortet der Agent ohne Ansicht“, denn 22 ist gemergt. |
| 9. Daten bestehender Nutzer vorwärts und rückwärts verträglich | nein | Rückwärts unkritisch: Antworten sind gewöhnliche Nachrichten, der Ordner bleibt stehen (docs/breaking-changes.md:31), `readAgentProfile` liest nur `<id>.md`. Vorwärts nicht: Das Journal wird unlesbar (AGENT-1), und ein bestehendes Profil `assistant` ändert sein Verhalten (AGENT-4). |

### AGENT-1 · P0 · hält auf: Der Agent fällt nach einigen hundert Nachrichten in vielen Chats dauerhaft aus

- **Stelle:** src/main/agents/journal.ts:24-26 und 97-108; src/shared/agents/world.ts (prunedChat)
- **Grund:** Selbst nachgestellt: 30 Chats mit Antworten zu 4000 Zeichen, bei Nachricht 167 `journal-unavailable`, nach Neustart ebenso. Die letzte bezahlte Antwort ist verloren, und nur das Löschen der Datei von Hand hilft.
- **Vorschlag:** Das gekürzte Weltbild auf eine Gesamtgröße begrenzen, Antworttexte einmal speichern, vor dem Schreiben prüfen, dass die Datei wieder lesbar ist. Test mit vielen Chats über die Grenze und Neustart.

### AGENT-2 · P1 · hält auf: Kommt ein Projektprofil `assistant` dazu, antwortet der mitgelieferte Agent trotzdem weiter

- **Stelle:** src/main/agents/runtime.ts:275-285 (wake) und 358-364 (messageReceived)
- **Grund:** Selbst nachgestellt: Die Übersicht ist leer, trotzdem startet ein Turn. Zwei Agenten antworten unter derselben Adresse, der Nutzer zahlt doppelt und sieht den zweiten in der Verwaltung nicht. Das widerspricht docs/breaking-changes.md:31.
- **Vorschlag:** In `wake` `rootOf` erneut fragen und die Instanz ruhen lassen; Test mit einem Profil, das nach dem ersten Takt entsteht.

### AGENT-3 · P1 · hält auf: Pausieren und Notstopp der Inbox halten den Agenten nicht an

- **Stelle:** src/main/agent-inbox/delivery-controls.ts:57-71; src/main/agents/runtime.ts:275-285; src/main/ipc/plugins/inbox/agent-chats.ts:46-58
- **Grund:** Am Code bestätigt: `open()` und die Laufzeit lesen keinen Pausenstand, und `manage('emergency')` kennt nur die Turns der Zustellung. Die Oberfläche verspricht „Laufende Turns stoppen und neue Starts in allen geöffneten Ordnern pausieren“. Ein Gedanke läuft bis zu 10 Minuten weiter, neue starten; ohne die App zu beenden gibt es keinen Halt. Die Umbau-Sitzung hat zugesagt, dass beides gelten soll.
- **Vorschlag:** Pausenstand (Inbox, Chat, Agent) über den Port `AgentChats` liefern und den Notstopp an die Laufzeit geben, die laufende Gedanken abbricht. Die Pause am Agenten wieder zeigen, den Tray-Zähler um Gedanken ergänzen.

### AGENT-4 · P1 · hält auf: Eine schlichte Notiz startet fremde Agenten, sobald `agent:assistant` mit adressiert ist

- **Stelle:** src/renderer/src/composables/use-inbox-composer.ts:47 und 80-85
- **Grund:** Selbst nachgestellt mit einem Entwurf ohne erwartete Antwort: builder allein false, builder und assistant true, ein Projektprofil `assistant` allein true. Das kostet Turns gegen die Wahl des Nutzers und ändert das Verhalten bestehender Profile.
- **Vorschlag:** Nur erzwingen, wenn der mitgelieferte Agent gemeint ist und als einziger Empfänger steht. Besser im Hauptprozess lösen: Jede belegte Nachricht des Menschen an ihn zählt, ohne `expectsResponse` der ganzen Nachricht zu ändern. Beschriftung in InboxActivation.vue:35 angleichen.

### AGENT-6 · P2 · hält auf: Mit offenem Hauptordner und Worktree arbeitet der Agent im falschen Ordner

- **Stelle:** src/main/agents/runtime.ts:269-270 (environment)
- **Grund:** Am Code bestätigt: Ist der Hauptordner offen, gilt immer er. Der Nutzer hat mit E250 für diesen Meilenstein das Gegenteil entschieden: Ansicht und Gedanke kommen aus dem Fenster, in dem er schreibt. Nicht hinnehmbar, weil die Antwort sich unbemerkt auf einen anderen Branch und ein anderes Fenster bezieht und eine ausdrückliche Entscheidung verletzt. Die Frage in den „Antworten der Umbau-Sitzung“ ist mit E250 beantwortet.
- **Vorschlag:** Die Umgebung des schreibenden Fensters mit der Nachricht festhalten und für Ansicht und Gedanken nehmen; Test mit zwei Umgebungen an einem Stamm.

### REL-1 · P2 · hält nicht auf: Die erste Nachricht hinterlässt eine unversionierte Datei; der Hauptordner gilt dann als geändert

- **Stelle:** src/main/agents/journal.ts:23 (`IGNORE`) und 82-86; Wirkung in src/main/git/autopilot-sync.ts:17-22 und 50-53
- **Grund:** Die `.gitignore` nimmt `journal/` und `work/` aus, nicht sich selbst. In einem Probe-Repository meldet Git `?? .minimap/agents/assistant/.gitignore`. `dirty()` zählt unversionierte Dateien mit, also spult der Autopilot den Hauptordner nicht mehr vor („ungespeicherte Änderungen“), bis der Nutzer die Datei committet; auch andere Git-Schritte verlangen einen sauberen Ordner. Der Dialog „ins .gitignore eintragen“ deckt nur `.minimap/chats/`. Die Datei steht in docs/breaking-changes.md, die Folge nicht. Hält nicht auf: ein Commit behebt es, nichts geht verloren. Die Wirkung auf den Autopiloten ist gelesen, nicht im Lauf geprüft.
- **Vorschlag:** Für den mitgelieferten Agenten eine `.gitignore` schreiben, die sich selbst ausnimmt (`*`); für Agenten aus dem Projekt bleibt E154. Sonst die Folge in docs/breaking-changes.md nennen.
- **Frage an den Nutzer:** Soll der Ordner des mitgelieferten Agenten ganz außerhalb von Git bleiben? Empfehlung: ja, er enthält dort nur Daten dieses Rechners; Ordner eigener Agenten bleiben versioniert wie in E154.

### REL-2 · P2 · hält nicht auf: Dokumentation des Pakets ist an drei Stellen veraltet oder unvollständig

- **Stelle:** docs/breaking-changes.md:31; .scratch/agents-actors-and-personas/issues/71-mitgelieferter-agent.md, letzter Kommentar
- **Grund:** Ticket 71 sagt noch, der Agent antworte ohne Ansicht, bis 22 gebaut ist; 22 ist gemergt. Die Frage zu „Big-Brain verbunden“ gilt dort als offen, ist aber mit E247 entschieden. Kriterium 2 nennt im Kriterium selbst nicht, dass die Aktivierung durch den Nutzer erst mit 77 kommt. docs/breaking-changes.md verspricht „wie bisher“ für bestehende Profile.
- **Vorschlag:** Mit den Behebungen einen Kommentar in 71 ergänzen (22 gemergt, E247, E248, E250, bekannte Grenzen) und Zeile 31 erst nach AGENT-2 und AGENT-4 so stehen lassen.

### AGENT-5 · P2 · hält nicht auf: „Neuer Chat“ mit der Art „Nachricht“ an Minimap bleibt ohne Antwort

- **Stelle:** src/renderer/src/components/agent-inbox/InboxNewChat.vue:46-49; src/main/agent-inbox/checkpoint.ts (eligible)
- **Grund:** Am Code offen: `kindPatch` setzt `expectsResponse` auf false, `eligible` verlangt es. Vorgabe ist „Frage“, darum hinnehmbar.
- **Vorschlag:** Zusammen mit AGENT-4 im Hauptprozess lösen.

### AGENT-7 · P2 · hält nicht auf: Nach dem Schließen der Umgebung startet eine vorgemerkte Nachricht noch einen Gedanken

- **Stelle:** src/main/agents/runtime.ts:146-162 und 193-233
- **Grund:** Selbst nachgestellt: zwei Turns, der zweite nach dem Schließen. Ein unerwarteter, bezahlter Start, aber höchstens einer je wartender Nachricht, die der Nutzer selbst schrieb.
- **Vorschlag:** Vor `think` prüfen, ob die Umgebung offen ist; sonst beim nächsten Öffnen nachholen.

### AGENT-13 · P2 · hält nicht auf: Beliebig viele Gedanken laufen zugleich

- **Stelle:** src/main/agents/runtime.ts:275-285
- **Grund:** Selbst nachgestellt: 30 offene Nachrichten ergeben beim Öffnen 30 gleichzeitige Turns. Der Auslöser ist selten; `maxConcurrentRuns: 1` im Profil liest die Laufzeit nicht.
- **Vorschlag:** Kleine Obergrenze je Agent, der Rest wartet.

### AGENT-11 · P2 · hält nicht auf: Ein einzelner Schreibfehler verwirft eine bezahlte Antwort und legt den Agenten bis zum Neustart still

- **Stelle:** src/main/agents/runtime.ts:130-140 und 251-268
- **Grund:** Am Code offen: `broken` wird nie zurückgesetzt. Seltener Auslöser, ein Neustart heilt.
- **Vorschlag:** Vorübergehende Gründe beim nächsten Ereignis erneut versuchen, das Ergebnis solange halten.

### AGENT-8 · P2 · hält nicht auf: Sessions des Agenten erscheinen nach Neustart oder Unterbrechung als gewöhnliche Sessions

- **Stelle:** src/main/agents/runtime.ts (sessions, ownSessions)
- **Grund:** Am Code offen. Zwei Schreiber zugleich verhindert die gemeinsame Reservierung, darum nur Verwirrung in der Liste.
- **Vorschlag:** Alle je benutzten Kennungen je Rechner merken und ohne offene Umgebung liefern.

### AGENT-14 · P2 · hält nicht auf: Ein erreichtes Limit des Kontos hält den Agenten nicht vom Start ab

- **Stelle:** src/main/app/minimap-agents-parts.ts:48 und 97-106
- **Grund:** Am Code offen: `connected` fragt `hold` nicht. Der Turn scheitert dann mit genanntem Grund.
- **Vorschlag:** `hold` in `connected` fragen und den Grund weitergeben.

### AGENT-12 · P2 · hält nicht auf: Ein gescheitertes Lesen des Geheimnisses verwirft alle Journale

- **Stelle:** src/main/app/minimap-agents-parts.ts:74-93
- **Grund:** Am Code offen: `load` legt bei jedem fehlenden Wert ein neues Geheimnis an. Selten; schon Beantwortetes bleibt über den Chat geschützt.
- **Vorschlag:** „Fehlt“ und „nicht lesbar“ trennen, das Format prüfen.

### AGENT-9, AGENT-10, AGENT-15 · P2 · hält nicht auf: Weitere bekannte P2 ohne eigene Produktwirkung heute: AGENT-9, AGENT-10, AGENT-15

- **Stelle:** src/shared/prompts/agent-thought.ts:21-23; src/shared/contract/minimap-agents.ts; src/shared/agents/model.ts
- **Grund:** Seit den Merges unverändert, also offen. AGENT-9 trifft nur sehr lange Nachrichten in neuen Sessions, AGENT-10 wirkt erst mit app-rahmen/132, AGENT-15 erst mit Agenten aus Projektdateien (75).
- **Vorschlag:** AGENT-9 mit einem gemeinsamen Budget beheben, AGENT-10 in die Einordnung eintragen, AGENT-15 als Kriterium in Ticket 75.

**Nicht geprüft:**

- Live-Prüfung in der laufenden App (Kriterium 6 von Ticket 71, offene Prüfung in Ticket 22): Antwort mit und ohne Big-Brain, Verwaltung mit „Warum?“; nur Komponententests gefahren. Bilder gibt es darum keine.
- Ein echter Gedanke mit einem angemeldeten Claude-Konto (Kosten, Dauer, Werkzeug view_show).
- npm run quality:change (Kriterium 1) und der Lauf der CI an diesem Commit.
- E2E: Eine Suche in tests/e2e nach `agent:assistant` und „mitgelieferte“ ergab keinen Fall für diesen Agenten.
- AGENT-3 und AGENT-6 selbst nur am Code bestätigt, nicht durch Ausführen; AGENT-5, 8 bis 12, 14 und 15 am unveränderten Code beziehungsweise nach der Gegenprüfung der Review-Sitzung.
- Die Wirkung der unversionierten Datei auf einen laufenden Autopiloten (nur Git-Status in einem Probe-Repository und Code).
- Verhalten unter Windows und macOS.

## UX: nicht frei

Mit angemeldetem Claude und den Vorgaben der App beantwortet der Agent keine einzige Nachricht: Jede endet mit „Kein Ergebnis: Ungültige Eingabe.“ (neuer P0, in der Live-App, im E2E-Bau und am Schema belegt). Pausieren und Notstopp halten ihn nicht an (AGENT-3, jetzt nachgestellt), und im Chat steht während des Denkens weder ein Statuswort noch ein Weg zum Stoppen. Ohne Big-Brain, bei schmaler Breite, mit der Tastatur in Detail und Dialog und auf Englisch funktioniert die Oberfläche; dort bleiben nur P2.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | nein | Ohne Big-Brain kommt eine Antwort: Bild agent/07-antwort-ohne-brain.png. Mit angemeldetem (nachgebautem) Claude und Vorgabeeinstellungen steht auf jede Nachricht „Kein Ergebnis: Ungültige Eingabe.“: .../39-live-P0.png (npm run live) und .../18-P0-chat.png (Bau aus build:e2e). Claude wird dabei nie mit einem Turn gestartet. Erst mit mcpServerMinimap=false im Testprofil kommt eine Antwort: .../24-fertig-trotz-pause.png |
| 2. Zustände leer, lädt, Fehler, gesperrt | nein | Leer: 02-inbox-leer.png. Fehler mit Grund als Wort: 28-verz-limit.png („Big-Brain ausgefallen: Limit erreicht“). Lädt: Im Chat fehlt jeder Hinweis, dass der Agent denkt oder eine Nachricht vorgemerkt ist: 19-denkt-chat.png, 20-vorgemerkt.png. Gesperrt: Bei „Pausiert“ und nach dem Notstopp denkt und antwortet er weiter: 23-pausiert.png, 30-nach-notstopp.png, 31-antwort-nach-notstopp.png (alle unter Bild agent/) |
| 3. Tastatur und Fokus | ja | Per CDP mit echten Tasten: Enter auf der Zeile öffnet das Detail, Fokus auf „Schließen“, Tab läuft im Dialog um, Esc gibt den Fokus an die Zeile zurück. „Warum?“ ist per Tab erreichbar und öffnet mit Enter, der Fokusring ist sichtbar (09-warum-offen.png). „Neue Unterhaltung“ setzt den Fokus ins Textfeld, Strg+Enter sendet im Dialog und im Composer. „Big-Brain verbinden“ setzt den Fokus auf die Überschrift „Anbieter / Konten“. |
| 4. Schmale Breite | ja | Bild agent/38-schmal-bogen.png: Chat, Verzeichnis und Detail bei 600 und 420 px Fensterbreite, dazu 820 px einzeln (35-, 36-, 37-schmal-*-820.png). Gemessen: kein Element des Composers ragt hinaus, scrollWidth gleich clientWidth im Verzeichnis (556 und 376 px). |
| 5. Hell und dunkel | entfällt | Die App hat nur die dunkle Oberfläche: src/renderer/src/styles/tokens.css:55 color-scheme dark. Hell gibt es nur für die Leseansicht von Dateien (tokens.css:236, .markdown-view[data-profile='file']). Der Diff 2fa2cd20c^1..2fa2cd20c unter src/renderer fügt keine festen Hexfarben hinzu, nur Variablen wie --muted, --blue und --red. Dunkel geprüft in allen Bildern. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | nein | Oberfläche in beiden Sprachen vollständig aus dem Katalog: 32-en-verzeichnis.png, 33-en-detail.png, 34-en-chat.png; src/shared/i18n/de\|en/inboxProfile.ts und agent-messages.ts. Nicht erfüllt: rohe Kennungen vor dem Nutzer: „Seite · inbox“ in der Antwort (07-antwort-ohne-brain.png), „assistant:“ statt „Minimap:“ in der Seitenleiste (34-en-chat.png), „human:owner“ im Detail (04-detail.png). Dazu der irreführende Satz „Was ich gerade sehe:“ aus dem Mund des Agenten. |
| 7. Status auch als Wort | nein | Verzeichnis und Detail zeigen das Wort neben dem Punkt: „Wartet“, „Denkt“, „Big-Brain ausgefallen: Limit erreicht“ (03-verzeichnis.png, 22-detail-denkt.png, 28-verz-limit.png). Im Chat, wo der Nutzer auf die Antwort wartet, steht kein Status (20-vorgemerkt.png). Während „Pausiert“ zeigt das Verzeichnis „Denkt“ (23-pausiert.png). |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes, Verständlichkeit | entfällt | git diff --stat 2fa2cd20c^1 2fa2cd20c und 4b02f885b^1 4b02f885b: keine Datei unter scripts/, kein neuer Eintrag in package.json, kein neuer Befehl für den Nutzer. src/shared/cli-calls/claude-runs.ts ändert nur den internen Aufruf von claude. |

### REL-3 · P0 · hält auf: Mit verbundenem Claude scheitert jede Nachricht mit „Ungültige Eingabe“

- **Stelle:** src/shared/agent-provider.ts:133-138 (server als strictObject mit command und args); src/main/adapters/studio-tool/host.ts:77 (serverCommand liefert immer env: {}); src/main/app/agent-api-host-parts.ts:40; src/main/agents/thought.ts (agentApi aus access.server)
- **Grund:** Im Zusammenbau reicht agentApiServer den Befehl aus serverCommand samt env weiter. turnInputSchema lehnt den zusätzlichen Schlüssel ab: „Invalid key: Expected never but received "env"“ (agentApi.server.env). claudeTurns gibt deshalb invalid-input zurück, bevor Claude startet. mcpServerMinimap ist ab Werk an, also trifft es jeden Nutzer mit angemeldetem Claude bei jeder Nachricht. Nachgestellt in npm run live (39-live-P0.png), im Bau aus build:e2e (18-P0-chat.png, 17-P0-detail.png) und mit serverCommand und turnInputSchema direkt aus dem Baum release-umbau (success: false). Mit mcpServerMinimap=false antwortet der Agent, dann aber ohne Token. Der Test in tests/unit/main/app/minimap-agents-parts.test.ts:110 übersieht es, weil sein Ersatz nur command und args liefert. Der Text gibt zudem dem Nutzer die Schuld.
- **Vorschlag:** In runThought nur command und args übernehmen oder env im Schema und im Typ SessionServerCommand führen. Dazu ein Test, der agentApiHostParts bzw. serverCommand wirklich durch den Turn schickt, und eine E2E-Journey mit nachgebautem claude: Nachricht an Minimap, Antwort im Chat.

### AGENT-3 · P1 · hält auf: Pausieren und Notstopp halten den Agenten nicht an

- **Stelle:** src/main/agents/runtime.ts (wake, messageReceived); src/main/ipc/plugins/inbox/agent-chats.ts (open); src/main/agent-inbox/delivery-controls.ts:63-70
- **Grund:** Offen und jetzt in der App nachgestellt. Nach „Pausieren“ startete die vorgemerkte zweite Nachricht einen neuen Claude-Lauf (Aufrufprotokoll 11:59:34), die Antwort erschien unter „Inbox angehalten“ (24-fertig-trotz-pause.png). Der Dialog verspricht „Laufende Turns stoppen und neue Starts in allen geöffneten Ordnern pausieren“ (29-notstopp.png). Nach „Stoppen“ stand der Agent weiter auf „Denkt“ (30-nach-notstopp.png), antwortete noch und begann den nächsten Lauf. Ein Sicherheitsknopf hält damit sein Versprechen nicht, und es kostet weiter Turns.
- **Vorschlag:** Wie von der Umbau-Sitzung zugesagt: Pausenstand über AgentChats melden, der Notstopp bricht laufende Gedanken ab. Das Verzeichnis zeigt dann „Pausiert“.

### REL-4 · P1 · hält auf: Im Chat ist nicht zu sehen, dass der Agent denkt oder eine Nachricht wartet

- **Stelle:** src/renderer/src/components/agent-inbox/InboxConversation.vue und InboxComposer.vue (kein Bezug auf useInboxAgents().of(...).status); Stand nur in InboxDirectory.vue und InboxAgentDetail.vue
- **Grund:** Nach dem Senden steht nur die eigene Nachricht da, ohne Wort und ohne Stoppen, bis zu zehn Minuten lang (THOUGHT_MS). Eine zweite, vorgemerkte Nachricht sieht genauso aus wie eine verlorene (20-vorgemerkt.png). „aktiviert 1 Agenten“ am Composer steht dort immer. Agenten aus dem Projekt zeigen im selben Chat „in Arbeit“ mit „Stoppen“ (Journey agent-antwortet.e2e.mjs). Der Status „Denkt“ steht nur auf dem Reiter „Agenten“. Das verletzt „Status immer auch als Wort“ genau an der Stelle, die das Ticket baut.
- **Vorschlag:** Im Chat unter der Nachricht den Stand als Wort zeigen („Minimap denkt“, „vorgemerkt“) mit „Stoppen“, aus dem Stand je Chat, den die Laufzeit schon führt. „Offene Aufträge“ im Detail aus derselben Quelle: Es zeigt beim Denken 0 (22-detail-denkt.png).

### AGENT-5 · P2 · hält nicht auf: Neue Unterhaltung mit der Art „Nachricht“ bleibt ohne Antwort

- **Stelle:** src/renderer/src/components/agent-inbox/InboxNewChat.vue:49; src/main/agent-inbox/checkpoint.ts:114
- **Grund:** Offen, in der App nachgestellt: Es kommt keine Antwort (26-nachricht-unbeantwortet.png). Der Dialog sagt vorher „Startet keinen Agenten“ (25-neu-nachricht.png), die Vorgabe ist „Frage“. Direkt danach steht im Composer desselben Chats „aktiviert 1 Agenten“, die Regel wechselt also innerhalb eines Chats.
- **Vorschlag:** Im Hauptprozess entscheiden: Jede belegte Nachricht des Menschen nur an Minimap erwartet eine Antwort, gleich aus welchem Dialog.

### REL-5 · P2 · hält nicht auf: Der Agent rät zu „Big-Brain verbinden“, obwohl Claude angemeldet ist

- **Stelle:** src/main/app/minimap-agents-parts.ts:99-106 (connected); src/main/providers/policy.ts:59; src/main/agents/runtime.ts:94 und 290
- **Grund:** connected() fasst „abgemeldet“, „in der Umgebung nicht erlaubt“, „Konto gesperrt“ und „Git zu alt“ zu einem Nein zusammen. Nachgestellt mit unbrauchbarem Git: Die Einstellungen zeigen „angemeldet“ (10-einstellungen.png), der Agent antwortet weiter mit „Big-Brain verbinden: Einstellungen › Anbieter“ (11-denkt-chat.png der ersten Runde, Ablauf im Protokoll), und dort ist nichts zu tun. Außerdem liest das Fenster den Stand nach dem Anmelden nicht neu: Er kommt nur beim ersten Laden oder nach einem Ereignis und ist bis zu 60 s alt (aus dem Code gelesen).
- **Vorschlag:** Den Grund aus connected() weitergeben und in Status und Antwort nennen. Beim Öffnen des Verzeichnisses und nach einer Änderung der Anmeldung neu fragen.

### REL-6 · P2 · hält nicht auf: Die Antwort ohne Big-Brain ist kaum verständlich

- **Stelle:** src/shared/i18n/de/page-context.ts:8 (heading); src/shared/i18n/de/agent-messages.ts (viewAndOffer)
- **Grund:** Auf „Was siehst du gerade?“ und auf jede andere Frage kommt: „Was ich gerade sehe: Seite · inbox“ und „Big-Brain verbinden: Einstellungen › Anbieter.“ (07-antwort-ohne-brain.png). Der Satz stammt aus dem Kontext, den der Nutzer an Agenten schickt, und meint den Nutzer; vom Agenten gesagt ist er falsch. „inbox“ ist eine rohe Kennung. „Big-Brain“ erklärt die Oberfläche nirgends, und auf der Zielseite „Anbieter / Konten“ kommt das Wort nicht vor. Der Weg ist reiner Text ohne Link.
- **Vorschlag:** Eigene Überschrift für die Antwort („Du siehst gerade:“), Seitenname aus dem Katalog und ein Angebot, das den Anbieter nennt, etwa „Für Antworten Claude Code anmelden: Einstellungen › Anbieter › Konten“.
- **Frage an den Nutzer:** Soll die Oberfläche „Big-Brain“ sagen oder vom Anbieter sprechen? Empfehlung: in Antworten und Knöpfen den Anbieter nennen („Claude Code anmelden“) und „Big-Brain“ dem Glossar und den Entwicklern lassen.

### REL-7 · P2 · hält nicht auf: Seitenleiste und einige Dialoge nennen den Agenten „assistant“ statt „Minimap“

- **Stelle:** src/renderer/src/components/agent-inbox/SidebarInboxList.vue:39; ebenso InboxDeliveryDialog.vue:77 und InboxJobs.vue:27
- **Grund:** Dort sucht nameOf in inbox.profiles, der mitgelieferte Agent steht aber nur in inbox.recipients. Derselbe Chat heißt links „assistant: …“ und in der Liste daneben „Minimap: …“ (34-en-chat.png). Für die Seitenleiste in der App belegt, die beiden anderen Stellen sind gelesen.
- **Vorschlag:** An diesen Stellen inbox.recipients nehmen. Komponententest für die Seitenleiste mit dem mitgelieferten Agenten.

### REL-8 · P2 · hält nicht auf: Das Detail des Agenten zeigt leere und rohe Angaben

- **Stelle:** src/renderer/src/components/agent-inbox/InboxAgentDetail.vue (dl, description); src/shared/agent-profiles/shipped-agent.ts (description: '')
- **Grund:** Der Agent, den jeder Nutzer als ersten sieht, hat keine Beschreibung (leerer Absatz als Lücke), „Fähigkeiten –“ und „Darf schreiben an human:owner“ (04-detail.png). Wofür er da ist, steht nirgends. Der Wert human:owner ist für Projektprofile älter als das Paket.
- **Vorschlag:** Kurze Beschreibung aus dem Katalog, leere Zeilen weglassen, human:owner als „dich“ zeigen.

**Nicht geprüft:**

- Antwort mit MINIMAP_AGENT_TOKEN und dem Werkzeug view_show im Gedanken: Wegen des P0 startet kein Turn mit dem Server minimap.
- Status „Antwort nicht zugestellt“, „Verhalten fehlerhaft“, „Nicht aktiviert“ und „Journal nicht verfügbar“ in der App: nur im Katalog und in der Zuordnung gelesen (AGENT-1, AGENT-11 und AGENT-12 nicht nachgestellt).
- Rückfrage beim Beenden, während der Agent denkt („1 Gedanke eines Agenten wird beendet.“): nur der Text gelesen.
- Aktivierung eines Agenten aus dem Projekt (Kriterium 2 von Ticket 71): nicht gebaut, liegt bei Ticket 77.
- AGENT-2, AGENT-4 und AGENT-6 (Projektprofil assistant, mehrere Empfänger, zweites Fenster eines Worktrees) nicht in der App nachgestellt; ihr Stand aus der Review gilt weiter.
- Englische Antworttexte im Chat ohne Big-Brain: nur im Katalog gelesen.
- Echtes Claude, macOS und Windows, Screenreader. Git war in der App durch ein eigenes Programm ersetzt, das Version 2.48.1 meldet, weil sonst jeder Anbieter in dieser VM gesperrt ist.

## Architektur: nicht frei

Schnitt und Schichten des Agenten-Moduls stimmen, und die Rahmen-Regeln bestehen auch im Probe-Merge mit #357. Alle 15 Befunde der Review-Sitzung sind an 683a70344 noch offen, darunter der P0 (Dauerausfall durch das Journal), Notstopp ohne Wirkung und E250 nicht umgesetzt. Dazu sind quality:static, quality:change und der Regeltest typenpaket rot, und origin/main (#333, seit 11:16 UTC) hat 23 Konflikte mit dem Stand.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L1, L3, L4, L5, L7 | ja | L4: Das Mini-Brain liest nur über gate.answer mit minimapAgentCaller (src/main/app/minimap-agents-parts.ts, operationsAt; Test „Das Mini-Brain am Tor der Agenten-API“ grün). L3: keine neue Operation am Schema vorbei. L5: Die Inbox trägt agentChats über denselben Behälter bei wie andere Beiträge. L7: Der Diff fasst keinen Weg der Terminal-Sessions an. L1: kein electron im Modul. Die Laufzeit entsteht aber erst in routeRequests (request-routes.ts:64) und braucht eine offene Umgebung; serve kommt laut Plan später. |
| 1. Leitsatz L2 (jede fachliche Fähigkeit ist zuerst eine Operation) | nein | minimap-agents.list und minimap-agents.changed stehen nur im Fenstervertrag (src/shared/contract/minimap-agents.ts, Ende der Datei). AGENT_OPERATIONS (src/shared/agent-api/catalog.ts) kennt sie nicht (AGENT-10). |
| 1. Leitsatz L6 (ein Weg zum Modell) | entfällt | Der Harness existiert noch nicht. Der Gedanke läuft über den Port AgentTurns (src/main/agents/thought.ts:67). Umhängen ist agents-actors-and-personas/78, Beleg an M3 (r-belege-je-meilenstein.md, U-A6 und U-A17). |
| 1. Leitsatz L8 (Zurückhaltung, ein Schreiber) | ja | Keine Hooks, keine fremde Konfiguration. Reservierung über dieselbe SessionOwnership (minimap-agents-parts.ts, reserve; thought.ts runThought). Höchstens ein Gedanke je Chat (tick.ts). Eine abweichende Session-Kennung weist der Adapter ab (claude-provider/turn-output.ts:61). Die Lücke AGENT-8 betrifft nur die Sichtbarkeit. |
| 2. A16 (Runtime führt Agenten mit Identität, Profil, Mini-Brain; der erste ist der mitgelieferte) | nein | Aufbau stimmt: shipped.ts, tick.ts, Instanz je Stamm und Agent. Im Betrieb fällt der Agent dauerhaft aus: eigene Probe mit 30 Chats zu 4000 Zeichen, tot bei Nachricht 166, nach Neustart „journal-unavailable“ (AGENT-1). Der Vorrang des Projektprofils gilt nicht zur Laufzeit (AGENT-2). Weitere Agenten (75 bis 77) sind an M3 fällig. |
| 2. A17 (jeder Lauf eines Agenten durch den Harness) | entfällt | An M3 fällig (agent-harness/10 bis 17, Ticket 78). Heute vorhanden: Zeitgrenze 10 min (THOUGHT_MS in thought.ts), der Server minimap mit Token je Lauf, Reservierung. Es fehlen Verbrauch und Dauer im Journal sowie ein Abbruch durch den Nutzer (AGENT-3). |
| 2. A22 (nur über Katalog, Ereignisse und Tor) | entfällt | An M3 fällig (Ticket 76, 78). Die Ansicht liest er schon über das Tor. Nachrichten und Antworten gehen dagegen über den Port AgentChats (src/main/ports/agent-chats.ts), nicht über eine Operation (E38). docs/architecture.md beschreibt das offen; Kriterium 2 von Ticket 78 löst es auf. |
| 2. A23 (was nur der Mensch auslöst) | ja | Das Paket bringt keine Operation, die Rechte erteilt. activation liefert fest undefined (minimap-agents-parts.ts), also ist kein Agent aus Projektdateien aktivierbar. Das Tor prüft den Zugriff unter der eigenen Kennung assistant. |
| 2. A6 (Übergang über AgentTurns) | ja | Übergang ist im Plan und in docs/architecture.md („Weg dorthin“, Zeile Agent-Runtime) genannt. Kein Import von CliCalls oder eines Adapters in src/main/agents; die Richtung Agenten → adapters verbietet richtungen.test.ts (46 Tests grün). |
| 3.1 Kein neuer fachlicher Fenstereintrag ohne Operation und ohne Zeile in der Liste | nein | minimap-agents.list und minimap-agents.changed: Die Suche nach minimap-agents und minimapAgents unter .scratch/architecture und .scratch/app-rahmen trifft keine Tabelle der Einordnung (AGENT-10). |
| 3.2 Kein Gesicht ruft einen Handler am Tor vorbei | ja | routes/minimap-agents.ts nimmt nur den Port MinimapAgents; das Mini-Brain ruft gate.answer. An den Gesichtern CLI, MCP und HTTP ändert der Diff nichts. Der Fenstereintrag selbst zählt unter 3.1. |
| 3.3 Schreiben unter control, Merkmal „nur der Mensch“ | entfällt | Das Paket legt keine Operation im Katalog an. |
| 3.4 Kein zweiter Schreiber in eine Session | ja | core.ownership wird durchgereicht (request-routes.ts), keine zweite Instanz. Kein write an einem PtyHandle. Ein besetzter Lauf endet als session-busy (thought.ts). |
| 3.5 Kein Lauf am Harness vorbei, keine Grenze im Terminal | ja | Geplanter Übergang, siehe A6. ContextHooks und Konfigurationen der Anbieter sind im Diff nicht berührt. Neuer Aufrufer von startTurn: thought.ts:67, siehe Befund zu agent-harness/13. |
| 3.6 Kein neues core-Sonderrecht | ja | tests/lint/core-glieder-erlaubt.ts ist in beiden Merges unverändert; core-glieder.test.ts 37 Tests grün. |
| 3.7 Keine Einstellung an der Schicht vorbei | ja | Keine neue Einstellung. mcpServerMinimap wird nur gelesen (request-routes.ts). Das Geheimnis für das Journal liegt in den Nutzerdaten, nicht in .minimap (host-parts.ts, agentJournalKey). |
| 3.8 electron nur im Adapter, Umgebung des Aufrufers, no-window | nein | Kein electron im Modul. Die Laufzeit nimmt aber den Hauptordner statt der Umgebung des schreibenden Fensters (runtime.ts, environment()). Eigene Probe mit Worktree und Hauptordner offen: view.show und cwd gehen beide an /projects/demo (AGENT-6, gegen E250). |
| 3.9 Kein neuer Import des Rahmens in einen Bereich | ja | Der Diff ändert im Renderer nur agent-inbox, use-inbox-* und inbox-Stores. Im Probe-Merge mit fork/pr-357/stand laufen rahmen-liste.test.ts (53) und importeure-der-rahmen-stores.test.ts (16) grün. |
| 3.10 Kein neuer Wert in festen Listen des Rahmens | ja | Keine Datei unter components/frame, frame, ui, start, setup oder search im Diff (git diff --name-only bd8fa8bdc HEAD -- src/renderer). |
| 3.11 Kein still geändertes Verhalten oder Gespeichertes | nein | Keine geänderte expect-Zeile im Diff des Pakets. Das Verhalten ändert sich aber still: use-inbox-composer.ts, expectsReply, setzt expectsResponse für alle Empfänger, sobald agent:assistant dabei ist, auch bei einem Projektprofil assistant (AGENT-4). |
| 4. Schichten und Tor | ja | Eigene Zonen agents-shared und agents-main (.fallowrc.jsonc), agents in .fallowrc.main.jsonc mit allow []. richtungen.test.ts mit acht neuen Verboten grün. Reinheitsregel agentsPure selbst geprobt: Date.now, new Date, Math.random, crypto und node:crypto werden gemeldet. Einschränkung: neue Importe der Domäne auf den Vertrag, siehe Befund. |
| 5. Ausnahmelisten nicht gewachsen, kein Regeltest abgeschwächt | ja | Das Paket trägt keine Ausnahme ein: nur neue Zonen, neue Verbote und eine neue ESLint-Regel. eslint-suppressions.json sinkt von 6 Dateien und 7 Einträgen auf 4 und 5. Der Zuwachs in core-glieder-erlaubt.ts (interactions) stammt aus erweiterungen/63 und ist dort verlangt. electronExceptions ersetzt den Freibrief für ganz src/main/app. |
| 5. Berührte Regeltests und statische Prüfung grün | nein | 18 Regeltestdateien gefahren, 17 grün. tests/lint/typenpaket.test.ts ist rot. npm run quality:static: 11 Punkte, davon 8 aus diesem Paket. npm run quality:change: 16 neue Befunde. |
| 6. Keine Doppelwege | nein | collect (src/main/agents/thought.ts) bildet collectTurn und collectWithRebuild (src/main/agent-inbox/turn-outcome.ts) nach, samt neuem Anlauf bei session-not-found (runtime.ts, think). Mit den übrigen M1-Paketen keine Überschneidung gefunden. |
| 7. Zusammenspiel mit dem App-Rahmen #357 | ja | git merge-tree --write-tree HEAD fork/pr-357/stand (931bd6965): Konflikte nur in docs/architecture.md (Absatz Regeltests) und docs/howto/entwicklungsbefehle.md, kein Codekonflikt. Gemeinsam berührt mit dem Paket: docs/architecture.md und tests/lint/proben.ts. |
| 8. docs/architecture.md und ADRs sagen, was gebaut ist | nein | Der Absatz „Minimap-Agenten“ und die Zeile unter „Weg dorthin“ stimmen. docs/breaking-changes.md sagt „der mitgelieferte Agent ruht“, das gilt zur Laufzeit nicht (AGENT-2, Probe: overview [], replies 1). docs/architecture.md:195 und 197 nennen 3 Operationen, der Katalog hat 7. |

### AGENT-1 · P0 · hält auf: Nach gut 150 Nachrichten in vielen Chats fällt der Agent im Projekt dauerhaft aus

- **Stelle:** src/main/agents/journal.ts:24-25, 97-100; src/shared/agents/world.ts (prunedChat)
- **Grund:** Selbst nachgestellt mit runtime-bench: 30 Chats, Antworten mit 4000 Zeichen, tot bei Nachricht 166, Status journal-unavailable, nach Neustart unverändert. Die Kürzung wirkt nur je Chat, in der App gibt es keinen Rückweg. A16 ist damit im Betrieb nicht erfüllt.
- **Vorschlag:** Das gekürzte Weltbild auf eine Gesamtgröße begrenzen, Antworttexte einmal speichern, vor dem Schreiben prüfen, dass die Datei wieder lesbar ist. Test: viele Chats über die Grenze, dann Neustart.

### AGENT-2 · P1 · hält auf: Mitgelieferter Agent antwortet weiter, wenn ein Projektprofil assistant dazukommt

- **Stelle:** src/main/agents/runtime.ts (messageReceived, wake)
- **Grund:** Selbst nachgestellt: rootOf liefert undefined, overview ist leer, trotzdem eine Antwort. Unter derselben Adresse antworten zwei. Die Zusage in shipped-agent.ts und docs/breaking-changes.md stimmt nicht.
- **Vorschlag:** In wake vor dem Lesen rootOf erneut fragen und die Instanz ruhen lassen; Test mit einem Profil, das nach dem ersten Takt entsteht.

### AGENT-3 · P1 · hält auf: Pausieren und Notstopp der Inbox halten den Agenten nicht an

- **Stelle:** src/main/agent-inbox/delivery-controls.ts:63-70; src/main/agents/runtime.ts (stop nur in dispose); src/main/ipc/plugins/inbox/agent-chats.ts (open)
- **Grund:** Am Code bestätigt: emergency bricht nur Turns der Zustellung ab, open() liest keine Pause, der AbortController der Laufzeit löst nur beim Ende der App aus. Die Antwort der Umbau-Sitzung (Punkt 2) legt fest, dass beides auch für den Agenten gilt.
- **Vorschlag:** Pausenstand über den Port AgentChats melden und den Notstopp an die Laufzeit geben, die laufende Gedanken abbricht.

### AGENT-4 · P1 · hält auf: Schlichte Notiz startet fremde Agenten, sobald agent:assistant unter den Empfängern ist

- **Stelle:** src/renderer/src/composables/use-inbox-composer.ts (expectsReply, sendDraft); src/renderer/src/components/agent-inbox/InboxActivation.vue
- **Grund:** Am Code bestätigt: expectsReply prüft nur die Adresse, und expectsResponse gilt für alle Empfänger. Das ändert still bestehendes Verhalten (Abweichung 11) und kostet Turns gegen die Wahl des Nutzers.
- **Vorschlag:** Die Antwortpflicht im Hauptprozess nur für den mitgelieferten Agenten ableiten, ohne expectsResponse der Nachricht zu ändern. Löst AGENT-5 mit.

### STATIK-1 · P1 · hält auf: quality:static und quality:change sind rot, überwiegend durch dieses Paket

- **Stelle:** src/shared/agents/model.ts:17; src/shared/contract/minimap-agents.ts:18; src/main/agents/index.ts:3, runtime.ts:52, thought.ts:20, 38, 63; src/main/ports/agent-chats.ts:24; src/shared/agents/world.ts:28, 224
- **Grund:** Selbst gelaufen. quality:static: 11 Punkte, davon 8 ungenutzte Exporte und Typen des Pakets. quality:change: 16 neue Befunde, dazu blockierende Komplexität in collect und apply. Kriterium 1 von Ticket 71 verlangt „ohne neuen Befund“. STATIK-1 ist als gemergt vermerkt, dieser Teil ist aber offen.
- **Vorschlag:** Exporte zurücknehmen, collect und apply teilen, danach beide Läufe wiederholen. Nicht aus diesem Paket: zwei nicht auflösbare Importe in tests/node-core/register.mjs, originOf und das doppelte parseRecord.

### REL-9 · P1 · hält auf: Regeltest typenpaket ist rot: Typen der Erweiterungs-API veraltet

- **Stelle:** packages/extension-api/types/shared/contract/events/index.d.ts (workflow.activation-changed, state)
- **Grund:** tests/lint/typenpaket.test.ts scheitert wiederholt an 683a70344. Mit dem Erzeuger je Commit verglichen: bis 4b02f885b und 26a9b9a3f aktuell, ab eda3a14d4 (studio-ecs/33) veraltet. Der Test gehört zu check:push (scripts/lib/check-push.mjs:21). Ursache ist also nicht dieses Paket, der gepushte Commit ist trotzdem rot.
- **Vorschlag:** Nach dem nächsten Merge von main neu schreiben: MINIMAP_API_TYPES=write npx vitest run --project lint tests/lint/typenpaket.test.ts.

### REL-10 · P1 · hält auf: Der Stand kollidiert mit origin/main: #333 ist gemergt, 23 Dateien im Konflikt

- **Stelle:** src/main/ipc/plugins/service-contributions.ts, src/main/ipc/routes/all.ts, src/main/ipc/routes/route-dependencies.ts, src/shared/agent-api/catalog.ts und 19 weitere
- **Grund:** git merge-tree --write-tree HEAD origin/main (443633fac) meldet 23 Konflikte, drei davon in Dateien dieses Pakets. Laut Bauauftrag startet GitHub bei einem Konflikt keinen Lauf, und main ist vor dem Push zu holen. Der Baubericht führt #333 noch als offen. Der geprüfte Commit kann so nicht der gepushte sein.
- **Vorschlag:** origin/main mergen; in service-contributions.ts agentChats und ecsModel in die neue Liste SERVICES aufnehmen; Typenpaket neu erzeugen; danach diesen Merge-Commit erneut prüfen.

### AGENT-6 · P1 · hält auf: Der Agent handelt in der Umgebung des falschen Fensters, gegen die Entscheidung E250

- **Stelle:** src/main/agents/runtime.ts (environment)
- **Grund:** Selbst nachgestellt: Worktree und Hauptordner offen, view.show und der Gedanke laufen im Hauptordner. Der Nutzer hat inzwischen mit E250 (im Bau, M1) entschieden, dass Ansicht und Gedanke aus dem Fenster kommen, in dem er schreibt. Darum höher als das P2 der Review-Sitzung: Es verletzt eine geltende Entscheidung und Abweichung 8 und bringt die Ansicht eines anderen Fensters in den Prompt.
- **Vorschlag:** Die Umgebung des schreibenden Fensters mit der Nachricht festhalten und an den Takt geben; Test mit zwei Umgebungen an einem Stamm.

### AGENT-5 · P2 · hält nicht auf: „Neuer Chat“ mit der Art „Nachricht“ an Minimap bleibt unbeantwortet

- **Stelle:** src/renderer/src/components/agent-inbox/InboxNewChat.vue; src/main/agent-inbox/checkpoint.ts:110-117
- **Grund:** eligible verlangt expectsResponse, unverändert seit dem Merge. Vorgabe im Dialog ist „Frage“, und der Dialog sagt „Startet keinen Agenten“.
- **Vorschlag:** Zusammen mit AGENT-4 im Hauptprozess lösen.

### AGENT-7 · P2 · hält nicht auf: Nach dem Schließen der Umgebung startet eine vorgemerkte Nachricht einen neuen Gedanken

- **Stelle:** src/main/agents/runtime.ts (take, think)
- **Grund:** Selbst nachgestellt: nach dem Schließen zwei Turns. Ohne offene Umgebung vergibt tokenOfAgent kein Token. Einzelner, seltener Lauf.
- **Vorschlag:** Vor think prüfen, ob die Umgebung der Nachricht offen ist; sonst beim nächsten Öffnen nachholen.

### AGENT-8 · P2 · hält nicht auf: Sessions des Agenten sind nach Neustart oder Unterbrechung sichtbar und fortsetzbar

- **Stelle:** src/main/agents/runtime.ts (sessions, ownSessions)
- **Grund:** Code seit dem Merge unverändert, nicht erneut nachgestellt. Die gemeinsame Reservierung verhindert zwei Schreiber.
- **Vorschlag:** Alle je benutzten Kennungen je Rechner merken und immer liefern.

### AGENT-9 · P2 · hält nicht auf: Budgets des Gedanken-Prompts übersteigen zusammen die Grenze des Turns

- **Stelle:** src/shared/prompts/agent-thought.ts:21-23
- **Grund:** 8 + 16 + 48 KiB ergeben 72 KiB bei einer Grenze von 64 KiB. Trifft nur sehr lange Nachrichten in einer neuen Session.
- **Vorschlag:** Ein gemeinsames Budget: erst die Nachricht, dann Ansicht und Verlauf aus dem Rest.

### AGENT-10 · P2 · hält nicht auf: Neuer fachlicher Eintrag im Fenstervertrag ohne Operation und ohne Vormerkung

- **Stelle:** src/shared/contract/minimap-agents.ts; src/shared/contract/index.ts
- **Grund:** Wörtlich Abweichung 1. A2 ist erst an M4 zu belegen und die geschlossene Liste gibt es noch nicht, darum heute ohne Wirkung für den Nutzer.
- **Vorschlag:** In der Einordnung eine Zeile mit dem auflösenden Ticket ergänzen (75 oder 78) und app-rahmen/132 darauf verweisen.

### AGENT-11 · P2 · hält nicht auf: Ein vorübergehender Schreibfehler legt den Agenten bis zum Neustart still

- **Stelle:** src/main/agents/runtime.ts (record, start: broken)
- **Grund:** broken wird an diesem Commit weiter nirgends zurückgesetzt. Selten, ein Neustart heilt es.
- **Vorschlag:** Vorübergehende Gründe beim nächsten Ereignis erneut versuchen und das Ergebnis solange halten.

### AGENT-12 · P2 · hält nicht auf: Gescheitertes Lesen des Geheimnisses verwirft alle Journale

- **Stelle:** src/main/app/minimap-agents-parts.ts (journalNames); src/main/adapters/mcp-http/token-file.ts:15-17
- **Grund:** read macht aus jedem Fehler undefined, load schreibt dann neu. Architektonisch leiht sich das Journal den Port McpTokenFile des Endpunkts, dessen Vertrag „fehlt“ und „unlesbar“ nicht trennt; docs/architecture.md (Daten) verlangt vier verschiedene Antworten.
- **Vorschlag:** Eigener kleiner Port für das Geheimnis mit getrennten Gründen; nur bei „fehlt“ anlegen und das Format prüfen.

### AGENT-13 · P2 · hält nicht auf: Beliebig viele Gedanken laufen zugleich

- **Stelle:** src/main/agents/runtime.ts (wake); src/shared/agent-profiles/shipped-agent.ts (maxConcurrentRuns)
- **Grund:** Die Suche nach maxConcurrentRuns unter src/main trifft nur die Inbox; die Laufzeit liest den Wert nicht. Der Auslöser ist selten.
- **Vorschlag:** Obergrenze je Agent aus dem Profil lesen, der Rest wartet.

### AGENT-14 · P2 · hält nicht auf: Bekanntes Limit des Kontos wird vor dem Gedanken nicht gefragt

- **Stelle:** src/main/app/minimap-agents-parts.ts (connected, accounts)
- **Grund:** hold steht im Typ, wird im Paket aber nie gerufen; Zustellung und Workflows fragen es vor jedem Start. Der Turn scheitert dann am Limit.
- **Vorschlag:** In connected hold fragen und den Grund weitergeben.

### AGENT-15 · P2 · hält nicht auf: readBehavior ist bei tiefen Bäumen etwa kubisch und läuft in den Stapelüberlauf

- **Stelle:** src/shared/agents/model.ts:87 ff.
- **Grund:** Code unverändert, nicht erneut gemessen. Heute nicht erreichbar, weil definitions nur den mitgelieferten Agenten liefert.
- **Vorschlag:** Grenze für Tiefe und Knotenzahl als Kriterium in Ticket 75.

### REL-11 · P2 · hält nicht auf: Zweiter Leser für den Ereignisstrom eines Turns, und agent-harness/13 kennt den neuen Aufrufer nicht

- **Stelle:** src/main/agents/thought.ts:60-85; src/main/agent-inbox/turn-outcome.ts:15-79; .scratch/agent-harness/issues/13-*.md
- **Grund:** collect wiederholt collectTurn samt neuem Anlauf bei session-not-found, ohne dessen Prüfung einer abweichenden Session-Kennung (die fängt heute der Claude-Adapter ab). agent-harness/13 verlangt „kein Aufrufer von startTurn außerhalb des Harness“, zählt den Agenten aber nicht auf und ist nicht an Ticket 78 gebunden. Heute ohne Wirkung für den Nutzer.
- **Vorschlag:** Einen gemeinsamen Leser neben den Port AgentTurns legen, den beide nutzen dürfen; das senkt zugleich die Komplexität aus STATIK-1. In agent-harness/13 den Agenten nennen und die Reihenfolge zu 78 klären.

### REL-12 · P2 · hält nicht auf: Neue Domäne importiert den Vertrag, entgegen der Zielrichtung

- **Stelle:** src/shared/agents/world.ts:16, model.ts:13, tick.ts:15, overview.ts:5
- **Grund:** docs/architecture.md nennt als Ziel „Domäne kennt den Vertrag nicht“ und zählt 58 Dateien in Gegenrichtung; das Paket fügt vier hinzu. Wörter für Status, Prädikate und Schritte stehen im Vertrag, auch das Format des Journals hängt daran. Die Regel ist ein Vorschlag (geteilte-domaene/04) und wird nicht geprüft.
- **Vorschlag:** Die Wörter in eine eigene Datei der Domäne legen, die Vertrag und Agenten importieren, oder die vier Dateien in geteilte-domaene/04 aufnehmen.

### REL-13 · P2 · hält nicht auf: docs/architecture.md nennt weiter 3 Operationen im Katalog

- **Stelle:** docs/architecture.md:195, 197
- **Grund:** AGENT_OPERATIONS hat seit studio-ecs/33 sieben Einträge, mit #333 kommen vier weitere. Stammt nicht aus diesem Paket.
- **Vorschlag:** Beim Merge von main die Zahl nachführen oder weglassen.

**Nicht geprüft:**

- Live-Prüfung des Agenten in der laufenden App (Kriterium 6 von Ticket 71) und ein echter Lauf mit angemeldetem Claude
- AGENT-3 nur am Code gelesen, nicht in der App nachgestellt
- AGENT-5 und AGENT-8 bis AGENT-15 am Code dieses Stands abgeglichen, die Proben der Review-Sitzung nicht wiederholt
- Volle Regeltests unter tests/lint, ganzes ESLint, Typprüfung, Coverage und E2E; gefahren wurden 18 einzelne Regeltestdateien und 20 Unit-Testdateien
- Probe „Entfernen“ der Erweiterung inbox (nur plugin-removal-list.test.ts grün und die Muster der Liste gelesen)
- Verhalten nach dem Merge von origin/main 443633fac, weil es diesen Stand noch nicht gibt
- Verhalten unter Windows und macOS
- CI-Lauf auf diesem Commit
