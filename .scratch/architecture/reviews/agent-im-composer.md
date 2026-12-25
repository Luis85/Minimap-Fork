# Befunde: Der mitgelieferte Agent antwortet im Composer (agents-actors-and-personas/71, agenten-zugriff/22)

Geprüft und gegengeprüft am 25. Dezember 2026 durch die Review-Sitzung. Merges `2fa2cd20c` und `4b02f885b`, Branch `pr-369/stand`. Ein P0, drei P1. **Behebung:** AGENT-4 und 5 behoben mit `c154cc275`, nachgeprüft und gegengeprüft; neu ist AGENT-N1 (P2). Übrige offen. W- und A-Nummern im Text sind die Nummern der beiden Prüfer (Wächter, Angreifer).

**Kriterien von Ticket 71:** 2 ist nicht belegt: Aktivierung durch den Nutzer und erneutes Fragen sind auf Ticket 77 verschoben, der Text des Kriteriums ist unverändert. 1 wartet auf `quality:change`, 6 auf die Live-Prüfung. Der Rest ist am Code belegt.

## AGENT-1. P0 · Nach 150 bis 700 Nachrichten in vielen Chats fällt der Agent im Projekt dauerhaft aus

**Stelle:** src/main/agents/journal.ts:24-25 und 97-100; src/shared/agents/world.ts:250-263 (prunedChat)

**Befund:** Das Journal beginnt ab 512 KiB neu mit `pruned(before)`. Gekürzt wird nur je Chat auf 20 Nachrichten; Chats fallen nie weg. Jeder Antworttext steht dreimal darin (message.reply, thought.answer, receipt.text), dazu die Ansicht in Quittung und Wirkung. Sind die gekürzten Chats zusammen größer als 2 MiB (`maxBytes`), scheitert das nächste `files.update` schon beim Lesen. `record` setzt dann `broken`. Beim Neustart scheitert auch `readText`, der Zustand bleibt also für immer.
Nachstellung mit runtime-bench und memoryFiles (dasselbe `update` wie der Node-Adapter):
30 Chats, Antworten 4000 Zeichen: tot bei Nachricht 154, Journal 2097345 B, journal-unavailable, nach Neustart journal-unavailable.
60 Chats, 1500 Zeichen: tot bei 343.
40 Chats, 500 Zeichen: tot bei 676.
Ein Chat mit 300 Nachrichten: lebt.
Der Gedanke, der die Grenze reißt, ist bezahlt und verloren. Danach bekommt jede Nachricht nie eine Antwort. In der App gibt es keinen Weg zurück, der Nutzer müsste die Datei von Hand löschen. Eine zweite Ursache mit gleichem Ende: Das Schema `text` (200000 Zeichen, world.ts:21) gilt nur beim Lesen. Eine Antwort mit 200001 Zeichen wird geschrieben, der Status ist danach `waiting`, nach dem Neustart `journal-unavailable`.

**Gegenprüfung** (nachgestellt): Probe wiederholt, dasselbe updateText wie im Node-Adapter: 30 Chats mit 4000 Zeichen tot bei Nachricht 154, 60 mit 1500 bei 343, 40 mit 500 bei 676. Danach und nach Neustart journal-unavailable, bei rund 2.097.xxx Bytes. Ein einzelner Chat mit 300 Nachrichten lebt. Eine Antwort mit 200.001 Zeichen macht das Journal nach dem Neustart unlesbar. prunedChat kürzt nur je Chat, und in der App gibt es keinen Rückweg. Gewöhnliche Nutzung über einige Wochen führt also zum dauerhaften Ausfall samt verlorener bezahlter Antwort: kaputtes Verhalten, P0.

**Vorschlag:** Das gekürzte Weltbild auf eine Gesamtgröße begrenzen: Erledigte Chats nur als `settled` und `session` behalten, Antworttexte einmal speichern. Vor dem Schreiben prüfen, dass Zeile und Datei wieder lesbar sind. Test: viele Chats über die Grenze, danach Neustart.

## AGENT-2. P1 · Der mitgelieferte Agent antwortet weiter, wenn während der Laufzeit ein Projektprofil `assistant` dazukommt

**Stelle:** src/main/agents/runtime.ts:358-363 (messageReceived), 336-349 (instancesFor)

**Befund:** Der Vorrang des Projektprofils wird nur in `instancesFor` über `rootOf` geprüft. `messageReceived` weckt vorhandene Instanzen direkt und fragt `rootOf` nicht erneut. Legt der Nutzer das Profil an oder kommt es mit `git pull`, startet die Zustellung der Inbox ihren Turn für das Profil, und der mitgelieferte Agent antwortet zusätzlich unter derselben Adresse `agent:assistant`.
Nachstellung: Umgebung öffnen, dann `rootOf` → undefined, dann Nachricht.
A overview []
A Antworten trotz Projektprofil: 1
Die Verwaltung zeigt ihn also nicht mehr, er antwortet aber (mit Big-Brain mit einem zweiten Claude-Turn). Das widerspricht der Zusage in src/shared/agent-profiles/shipped-agent.ts:6-7. Der Test in agent-chats.test.ts prüft nur `rootOf` für sich.

**Gegenprüfung** (nachgestellt): Probe wiederholt: rootOf wird undefined, overview ist leer, der Agent antwortet trotzdem einmal. messageReceived weckt vorhandene Instanzen, ohne rootOf zu fragen, und wake() prüft es auch nicht. Das bricht die Zusage in shipped-agent.ts und docs/breaking-changes.md („Dann gilt das Profil …, und der mitgelieferte Agent ruht“). Unter derselben Adresse antworten dann zwei. Der Zustand hält bis zum Neustart der App.

**Vorschlag:** In `wake` vor dem Lesen `rootOf` erneut prüfen und die Instanz ruhen lassen. Test: Profil entsteht nach dem ersten Takt.

## AGENT-3. P1 · Pausieren und Notstopp der Inbox halten den Agenten nicht an

**Stelle:** src/main/agents/runtime.ts:275-285 und 367-373; src/main/ipc/plugins/inbox/agent-chats.ts:51-63; src/main/agent-inbox/delivery-controls.ts:63-70

**Befund:** Notstopp (`manage emergency`, „Notstopp in allen Ordnern“, auch im Tray) setzt `settings.paused` und bricht nur die Turns ab, die in `turns` der Zustellung stehen. Der Gedanke des Agenten steht dort nicht. `open()` liest weder `settings.paused` noch `pausedThreads` oder `pausedAgents`. Folge: Ein laufender Gedanke läuft bis zu 10 Minuten weiter, und jede weitere Nachricht startet trotz „Pausiert“ einen neuen Claude-Turn. Die Pause je Agent ist für ihn ausgeblendet (InboxAgentDetail.vue, `pausable` … `&& !props.row.own`). Außer die App zu beenden gibt es keinen Weg, einen Gedanken zu stoppen. Vor dem Merge galt der Notstopp für jeden automatischen Turn der Inbox. Die Tickets 71, 76 und 77 nennen das nicht als offen. Aus dem Code gelesen, nicht nachgestellt.

**Gegenprüfung** (am Code, nicht nachgestellt): Kette gelesen: manage('emergency') setzt settings.paused und bricht nur turns der Zustellung ab (delivery-controls.ts). Die Laufzeit hat nur einen eigenen AbortController, der allein bei dispose der App auslöst, und bis zu 10 Minuten je Gedanke. open() liefert unabhängig von jeder Pause. Der Text der Oberfläche verspricht „Laufende Turns stoppen und neue Starts in allen geöffneten Ordnern pausieren“ und nimmt nur externe Agenten aus. In keinem Ticket als offen genannt.

**Vorschlag:** Den Port `AgentChats` den Pausenstand (Inbox, Chat) melden lassen und den Notstopp an die Laufzeit geben (Abbruch der laufenden Gedanken). Sonst als bewusste Lücke ins Ticket und dem Nutzer vorlegen.

## AGENT-4. P1 · Eine schlichte Notiz startet jetzt auch fremde Agenten, sobald `agent:assistant` unter den Empfängern ist

**Stelle:** src/renderer/src/composables/use-inbox-composer.ts:47 und 80-85

**Befund:** `expectsReply` prüft nur die Adresse. `expectsResponse: true` gilt dann für alle Empfänger der Nachricht, und genau das löst bei Profilen des Projekts einen Turn aus (`eligiblePublication` in dispatch-plan.ts).
Nachstellung mit einem Entwurf mit `expectsResponse: false`:
Nur Projektprofil `assistant` (nicht der mitgelieferte): expectsResponse true.
Chat an builder und Minimap: to [builder, assistant], expectsResponse true.
Nur builder: false.
Ein eigenes Profil `assistant`, das bisher auf Notizen nicht startete, startet nun bei jeder. In einer Gruppe startet auch der Builder ungewollt, bei `workspace` oder `full` steht er zur Freigabe an. Das kostet Turns gegen die Wahl des Nutzers.

**Gegenprüfung** (nachgestellt): Probe wiederholt: Projektprofil assistant allein sendet expectsResponse true trotz Entwurf false; builder und Minimap zusammen ebenso, builder allein false. expectsReply prüft nur die Adresse. Das widerspricht der Regel „Eine schlichte Nachricht erwartet keine Antwort“ (kindPatch, infrastructure/27, Nutzer) und kostet fremde Turns. Der Zusatz zu InboxActivation.vue:35 stimmt, ist aber nur eine Beschriftung.

**Vorschlag:** Nur erzwingen, wenn der mitgelieferte Agent gemeint ist (kein Projektprofil mit der Kennung) und er der einzige Empfänger ist. Sonst gilt die Wahl des Nutzers. Die Beschriftung in InboxActivation.vue:35 hat dieselbe reine Adressprüfung.

## AGENT-5. P2 · „Neuer Chat“ mit der Art „Nachricht“ an Minimap bleibt unbeantwortet

**Stelle:** src/renderer/src/components/agent-inbox/InboxNewChat.vue:49 und :204; src/main/agent-inbox/checkpoint.ts:114

**Befund:** Der Composer erzwingt eine Antwort („An den mitgelieferten Agenten immer: Er antwortet auf jede Nachricht“, use-inbox-composer.ts:44). Der Dialog „Neuer Chat“ tut das nicht: Bei der Art „Nachricht“ setzt kindPatch expectsResponse auf false (Probe: { kind: 'message', expectsResponse: false }). Der Koordinator nimmt nur Nachrichten mit erwarteter Antwort in pending auf, also liefert open() sie nie. Es entsteht kein Takt, keine Antwort und kein Status. Der Dialog zeigt dabei „Startet keinen Agenten“.

**Gegenprüfung** (nachgestellt): kindPatch('message') setzt expectsResponse false. InboxNewChat reicht das unverändert weiter, und eligible() in checkpoint.ts lässt die Nachricht aus pending. Also liefert open() sie nie. Die Zusage „Er antwortet auf jede Nachricht“ (use-inbox-composer.ts:44) gilt damit nur im Chat, nicht für dessen erste Nachricht. Abschwächung: Vorgabe im Dialog ist „Frage“ mit Antwort, und der Dialog sagt ehrlich „Startet keinen Agenten“. Darum P2. Eigener Fehler in die andere Richtung als A4, aber zusammen zu lösen.

**Vorschlag:** Mit W2 zusammen im Hauptprozess lösen: Jede belegte Nachricht des Menschen an agent:assistant zählt, gleich aus welchem Dialog sie kommt.

## AGENT-6. P2 · Mit offenem Worktree-Fenster liest der Agent die Ansicht des falschen Fensters

**Stelle:** src/main/agents/runtime.ts:251 (environment)

**Befund:** Ein Worktree teilt die Chats mit dem Hauptordner (Port agent-chats.ts). environment() nimmt den Hauptordner, wenn er offen ist, sonst die zuerst geöffnete Umgebung, nie die, aus der die Nachricht kam. Sind Hauptordner und Worktree offen und schreibt der Mensch im Worktree-Fenster, ruft das Mini-Brain view.show mit dem Hauptordner. windowFor (src/main/view/views.ts) sucht nur dort und liefert das andere Fenster. Diese Ansicht steht als „Was der Nutzer gerade sieht“ im Prompt oder in der Antwort, und auch der Gedanke läuft im Hauptordner. Kein Test hat zwei offene Umgebungen an einem Stamm.

**Gegenprüfung** (nachgestellt): Eigene Probe mit zwei Umgebungen an einem Stamm: Worktree zuerst geöffnet, dann der Hauptordner. view.show geht an /projects/demo, und auch der Gedanke läuft mit cwd /projects/demo. windowFor in views.ts sucht nur Fenster genau dieser Umgebung. Der Kommentar an environment() beschreibt die Wahl, aber weder Ticket noch Plan tragen, dass der Nutzer die Ansicht eines anderen Fensters bekommt.

**Vorschlag:** Die Umgebung des schreibenden Fensters mit der Nachricht festhalten oder unter den offenen Umgebungen des Stamms die mit dem zuletzt fokussierten Fenster nehmen. Dazu ein Test mit zwei Umgebungen.

## AGENT-7. P2 · Nach dem Schließen der Umgebung startet eine vorgemerkte Nachricht einen neuen Gedanken, ohne Token

**Stelle:** src/main/agents/runtime.ts:153 (take) und :185 (think)

**Befund:** Probe mit agentBench: m1 und m2 geschrieben, ein Turn läuft. Umgebung geschlossen, Turn 1 beendet: „Turns nach Schliessen 2“. Der Kopfkommentar sagt nur, dass ein laufender Gedanke zu Ende geht. Für den neuen Turn findet tokenOfAgent keine offene Umgebung mehr (innermostEnvironment), also läuft er ohne MINIMAP_AGENT_TOKEN, anders als Kriterium 4. Der Nutzer hat den Ordner geschlossen und zahlt trotzdem einen neuen Lauf. M11 meint die offene Umgebung im Tray, nicht die geschlossene.

**Gegenprüfung** (nachgestellt): Probe wiederholt: m1 läuft, m2 vorgemerkt, Umgebung geschlossen, m1 endet, danach zwei Turns. take() und think() prüfen environments nicht. Ohne offene Umgebung liefert tokenOfAgent nach seinem Vertrag kein Token, also läuft der neue Turn ohne MINIMAP_AGENT_TOKEN. Der Token-Teil ist gelesen, nicht nachgestellt.

**Vorschlag:** Vor think prüfen, ob message.environment noch offen ist. Sonst die Wirkung beschlossen lassen und beim nächsten Öffnen nachholen, wie recover() es für planned schon tut.

## AGENT-8. P2 · Die Sessions des Agenten sind nicht durchgehend verborgen

**Stelle:** src/main/agents/runtime.ts:287 (sessions) und :370 (ownSessions); src/shared/agents/world.ts:201

**Befund:** Probe: Nach einem Neustart ohne offene Umgebung gibt ownSessions() [] zurück, erst nach dem Lesen des Journals die Session. Nach einem unterbrochenen Gedanken bleibt es bei [], weil applyThoughtEnd chat.session löscht. Folgen: Die Startseite zählt die Session über pluginSessions mit. Ist die Inbox aus oder gibt es ein Profil „assistant“, entsteht keine Instanz: Die Session steht dann als gewöhnliche in der Liste und lässt sich fortsetzen. Wird die Inbox danach eingeschaltet, setzt der Agent dieselbe Session mit claude -p fort; ownership.reserve kennt kein angehängtes Terminal. Der Kommentar an ownSessions verspricht: „damit niemand sonst in sie schreibt“. Die Inbox löst denselben Fall mit idle.ownSessions aus den Journalen (sessions.ts: „auch aus früheren Läufen“). Die Kette bis zum zweiten Schreiber ist gelesen, nicht nachgestellt.

**Gegenprüfung** (nachgestellt): Der Kern stimmt. Nach einem Neustart ohne offene Umgebung ist ownSessions() leer, nach einem unterbrochenen Gedanken bleibt es leer. Die Liste zeigt solche Sessions, anders als bei der Inbox mit idle.ownSessions. Widerlegt ist die Kette zum zweiten Schreiber: Terminals und Agent teilen dieselbe Ownership-Instanz (provider-registry.ts:241, terminals.ts:104), und ein angehängtes Terminal hält dort über writers.enter eine Reservierung, bis writersOf leer ist. reserve() des Agenten scheitert dann mit session-busy. Eine unterbrochene Session setzt der Agent ohnehin nicht fort. Es bleibt bei Sichtbarkeit und Fortsetzbarkeit durch den Nutzer, also P2, kein P0.

**Vorschlag:** Alle je benutzten Session-Kennungen des Agenten je Rechner merken und ohne offene Umgebung liefern, auch beendete und unterbrochene.

## AGENT-9. P2 · Die Budgets des Gedanken-Prompts passen zusammen nicht in die Grenze des Turns

**Stelle:** src/shared/prompts/agent-thought.ts:23

**Befund:** Ansicht 8 KiB, Verlauf 16 KiB und Nachricht 48 KiB ergeben 72 KiB ohne Rahmen. composeTurnPrompt lehnt über TURN_LIMIT_BYTES (64 KiB) ab. Probe: Nachricht mit 50.000 Zeichen und Verlauf mit 20.000 Zeichen in einer neuen Session ergibt 66.114 Bytes und { reason: 'too-large' }. Der Chat bekommt dann „Kein Ergebnis: …“ statt einer Antwort, obwohl der Kopfkommentar das Kürzen je Abschnitt zusagt. Es trifft nur lange Nachrichten in einer neu begonnenen Session.

**Gegenprüfung** (nachgestellt): Probe wiederholt: Nachricht mit 50.000 und Verlauf mit 20.000 Zeichen ergeben 66.114 Bytes, composeTurnPrompt antwortet too-large. Die Budgets 8 + 16 + 48 KiB liegen zusammen über 64 KiB. Es trifft nur sehr lange Nachrichten in einer neu begonnenen Session.

**Vorschlag:** Ein gemeinsames Budget unter TURN_LIMIT_BYTES: erst die Nachricht, dann Ansicht und Verlauf aus dem Rest. Test an der Grenze über composeTurnPrompt.

## AGENT-10. P2 · Neuer fachlicher Eintrag im Fenstervertrag ohne Operation und ohne Vormerkung (Abweichung 1, A2)

**Stelle:** src/shared/contract/minimap-agents.ts:74; src/shared/contract/index.ts:109

**Befund:** minimap-agents.list und minimap-agents.changed sind fachlich (Agenten, Status, „Warum?“). Sie stehen weder im Katalog noch in einer Tabelle unter .scratch/architecture/research/einordnung/; die Suche nach minimapAgents und minimap-agents.list unter .scratch findet nichts. Die geschlossene Liste und ihr Test entstehen erst mit app-rahmen/132, dessen Blocker keinen Bereich der Agenten nennen. Heute bricht nichts; der Eintrag fällt erst dort auf.

**Gegenprüfung** (am Code, nicht nachgestellt): minimap-agents.list steht im Fenstervertrag, aber nicht im Katalog und in keiner Tabelle unter einordnung/. Die Suche nach minimap-agents trifft dort nichts. Das ist wörtlich Abweichung 1 in r-belege-je-meilenstein.md, und die Blocker von app-rahmen/132 nennen keinen Bereich der Agenten. A2 ist erst an M4 zu belegen, und die Liste gibt es noch nicht: heute kein Verstoß mit Wirkung, darum P2. Eine Zeile in der Einordnung mit dem auflösenden Ticket genügt.

**Vorschlag:** Den Eintrag in der Einordnung ergänzen, als lesende Operation oder mit dem Ticket, das ihn umhängt (etwa 75 oder 78), und app-rahmen/132 darauf verweisen.

## AGENT-11. P2 · Ein einzelner Schreibfehler am Journal legt den Agenten bis zum Neustart der App still und verwirft eine bezahlte Antwort

**Stelle:** src/main/agents/runtime.ts:129-140 (record) und 251-268 (start)

**Befund:** `broken` wird nie zurückgesetzt. Nachstellung: `update` liefert genau einmal `{reason:'busy'}`, während der Gedanke endet.
D journal-unavailable, replies 0, turns 1
nach Neustart: „Kein Ergebnis: Durch Neustart unterbrochen.“
Die fertige Antwort ist weg, eine zweite Nachricht bleibt liegen. Unter Windows genügt dafür ein Virenscanner oder Indexdienst, der die Datei kurz hält. Dasselbe gilt, wenn `journalName` beim Öffnen einmal scheitert: `journalNames` erlaubt danach einen neuen Versuch, `start` macht aber keinen.

**Gegenprüfung** (nachgestellt): Probe wiederholt: Einmal { reason: 'busy' } beim Ende des Gedankens ergibt journal-unavailable, keine Antwort, und m2 bleibt liegen. Nach dem Neustart kommt „Durch Neustart unterbrochen“. broken wird nirgends zurückgesetzt, auch nicht nach gescheitertem journalName. Das Anhalten ohne Beleg ist gewollt, die Endgültigkeit bei einem vorübergehenden Grund nicht. Seltener Auslöser, Neustart heilt: P2.

**Vorschlag:** Vorübergehende Gründe beim nächsten Ereignis erneut versuchen, das Ergebnis des Gedankens solange im Speicher halten. Nur ein unlesbares Journal bleibt endgültig.

## AGENT-12. P2 · Ein gescheitertes Lesen des Geheimnisses überschreibt es und verwirft damit alle Journale

**Stelle:** src/main/app/minimap-agents-parts.ts:78-83; src/main/adapters/mcp-http/token-file.ts:15-17

**Befund:** `McpTokenFile.read` gibt bei jedem Fehler (EACCES, EBUSY, EMFILE) `undefined`, genauso wie bei „fehlt“. `load()` schreibt dann sofort ein neues Geheimnis. Nachstellung mit einem einmal scheiternden Lesen: „Geheimnis nach einem gescheiterten Lesen ersetzt: true, Name anders: true“. Alle Journale aller Projekte heißen danach anders. Begonnene Gedanken gelten nicht mehr als unterbrochen, sondern laufen noch einmal (gegen Kriterium 5), und die Sessions der Chats fehlen in `ownSessions`. Auch eine beschädigte Datei wird ungeprüft genommen: Der Inhalt „x“ ergab einen gültigen Namen, damit wäre der Name zu erraten. Rechte (0600) und atomares Schreiben sind in Ordnung.

**Gegenprüfung** (nachgestellt): Probe wiederholt: Ein einmal scheiterndes Lesen ersetzt das Geheimnis, und die Journalnamen ändern sich. Der Inhalt „x“ wird als Geheimnis genommen. nodeMcpTokenFile.read macht aus jedem Fehler undefined, und load() schreibt dann neu. Beim Token des Endpunkts ist das harmlos, hier gehen alle Journale verloren. Bereits Beantwortetes schützt answered in agent-chats.ts; nur offene Gedanken laufen noch einmal. Selten, darum P2.

**Vorschlag:** „Fehlt“ und „nicht lesbar“ trennen, nur bei „fehlt“ anlegen. Das Format prüfen (64 Hex-Zeichen), sonst ruhen und den Grund nennen.

## AGENT-13. P2 · Beliebig viele Gedanken laufen zugleich, und alte Nachrichten lösen beim Öffnen alle auf einmal aus

**Stelle:** src/main/agents/runtime.ts:275-285; src/shared/agents/tick.ts:117-122

**Befund:** Begrenzt ist nur je Chat. Nachstellung: 30 offene Nachrichten in 30 Chats, dann Umgebung öffnen: „gleichzeitige Gedanken in 30 Chats: 30“, also 30 claude-Prozesse. Dazu kommt es etwa, wenn der Nutzer ein eigenes Profil `assistant` löscht: `open()` nimmt jede belegte Nachricht ohne Antwort an diese Adresse, gleich wie alt. Das Profil des Agenten nennt `maxConcurrentRuns: 1`, die Laufzeit liest den Wert nicht. Die Zustellung der Inbox hält sich an solche Grenzen.

**Gegenprüfung** (nachgestellt): Probe wiederholt: 30 offene Nachrichten in 30 Chats ergeben 30 gleichzeitige Gedanken. „Ein Gedanke je Chat“ ist entschieden (E41), eine Obergrenze je Agent legt der Plan nicht fest. maxConcurrentRuns: 1 im Profil des Agenten liest die Laufzeit nicht. Der Auslöser (viele offene Chats auf einmal) ist selten; wegen Kosten und Speicher lohnend, P2.

**Vorschlag:** Eine kleine Obergrenze je Agent (`maxConcurrentRuns`), der Rest wartet.

## AGENT-14. P2 · Das bekannte Limit des Kontos zählt nicht: Jede Nachricht startet trotzdem einen Turn

**Stelle:** src/main/app/minimap-agents-parts.ts:48 und 99-106

**Befund:** `accounts` ist als `Pick<UnattendedAccount, 'of' | 'hold'>` erklärt, `hold` ruft aber niemand. Zustellung (delivery-providers.ts:76) und Workflows (workflow-account.ts:24) fragen es vor jedem Start; der Port beschreibt es als das, was gegen einen Start spricht. Der Agent meldet bei erreichtem Limit weiter „Big-Brain verbunden“, startet je Nachricht einen CLI-Prozess und antwortet „Kein Ergebnis: Limit erreicht“. Aus dem Code gelesen.

**Gegenprüfung** (nachgestellt): Eigene Probe über composeMinimapAgents mit hold = rate-limited: hold wird nie gefragt, ein Turn startet, die Antwort lautet „Kein Ergebnis: Limit erreicht.“. accountTurns und connected() prüfen nur accountStop. Die Zustellung fragt hold vor jedem Start (delivery-providers.ts:76). Der Turn scheitert am Limit, darum nur P2.

**Vorschlag:** In `connected` `hold` fragen und den Grund weitergeben, oder `hold` aus den Quellen streichen.

## AGENT-15. P2 · `readBehavior` ist bei tiefen Bäumen etwa kubisch und wirft ab rund 1600 Ebenen

**Stelle:** src/shared/agents/model.ts:81-114

**Befund:** Verschachtelte `sequence` mit je einem Kind: Tiefe 200: 36 ms, 400: 283 ms, 800: 2336 ms (rund 30 KB JSON). 1600: „WIRFT Maximum call stack size exceeded“ statt `behavior-invalid`. `waitsAfterEvent` läuft je Sequenz mehrfach über den ganzen Unterbaum. `createInstance` ruft das vor der Prüfung der Aktivierung auf. Heute ist es nicht erreichbar, weil `definitions` nur den mitgelieferten Agenten liefert. Ab Ticket 75 blockiert ein geklonter, nicht aktivierter Baum damit den Hauptprozess. Breite Bäume sind linear (200000 Knoten: 409 ms).

**Gegenprüfung** (nachgestellt): Probe wiederholt: sequence Tiefe 200 114 ms, 400 963 ms, 800 9,4 s (Maschine unter Last), ab 1600 „Maximum call stack size exceeded“ statt behavior-invalid. createInstance und adopt rufen readBehavior vor der Aktivierung. Heute nicht erreichbar, weil definitions nur den mitgelieferten Agenten liefert; Ticket 75 nennt keine Grenze für Tiefe oder Größe. Darum höchstens P2, auch als Kriterium in 75 lösbar.

**Vorschlag:** Tiefe und Knotenzahl vor dem Schema begrenzen und die Ereignisprüfung in einem Durchlauf rechnen. Spätestens als Kriterium in Ticket 75.

## AGENT-N1. P2 · Eine unbeantwortete schlichte Nachricht geht verloren, wenn zwischendurch ein Projektprofil `assistant` auftaucht

**Stelle:** src/main/agent-inbox/checkpoint.ts:117-131 (`forShippedAgent`, `eligible`) und 141-155, neu mit `c154cc275`.

**Befund:** Solange das Profil da ist, lässt `eligible()` die Vormerkung fallen; danach ist die Nachricht bekannt und kommt nicht wieder. Nachgestellt: offene Nachrichten nach Senden, Profil anlegen, Profil löschen 1, 0, 0; vorher 1, 1, 1. Betroffen ist nur, was der Agent noch nicht im Journal hat. Selten; die Nachricht bleibt im Chat stehen.

**Vorschlag:** `shippedRests && !waiting.has(row.id)` (erprobt), dazu ein Test mit dieser Folge. Zusammen mit AGENT-2 umsetzen.

## Antworten der Umbau-Sitzung (25. Dezember 2026)

1. Kriterium 2: Der Haken bleibt offen, bis Ticket 77 gebaut ist; bis dahin „nicht belegt“.
2. Pausieren und Notstopp der Inbox gelten auch für den mitgelieferten Agenten; ein laufender Gedanke endet mit dem Notstopp (AGENT-3).
3. Die Ansicht kommt aus der Umgebung des schreibenden Fensters (AGENT-6). Wo der Gedanke arbeitet, fragt die Umbau-Sitzung den Nutzer; offen.

## Nachprüfung von AGENT-2, AGENT-6, AGENT-N1 und REL-1, 25. Dezember 2026

Branch `pr-369/befunde-agent-fenster`, `a8a26082f`, geprüft und gegengeprüft. **Alle vier sind weg, kein neuer P0 oder P1.** Der Branch enthält AGENT-1 und darf erst mit dessen Urteil gemergt werden.
- **AGENT-2:** Der mitgelieferte Agent ruht sofort und ohne Neustart. Kein zweiter Schreiber in einer Session. Ruhende Antworten übersteht das gekürzte Journal: 12 von 12 kamen an.
- **AGENT-6:** Die Umgebung kommt aus dem Hauptprozess. In keiner Probe landete eine Wirkung im falschen Ordner. `folder-data.ts` ist in Ordnung.
- **REL-1:** `git status` bleibt leer, die Git-Dateien des Nutzers bleiben unberührt, wie E252 es verlangt.
- **Erwartungen:** eine geändert, durch E252 gedeckt (`.gitignore` des Agenten); der Block zu AGENT-2 zog unverändert um.
- **Nicht geprüft:** Typen, ESLint, E2E, Handy, die gebaute App, der echte Turn eines Projektprofils.

Neue Befunde, alle P2 und nachgestellt:

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| AGENT-N2 (neu durch die Behebung) | `src/main/agents/runtime.ts:289` und `:345` | Liegt gerade `.git/index.lock`, hält das der Agent für ein Projektprofil. Bei `git commit -a` dauert das den ganzen pre-commit-Hook. Gedanke oder Antwort bleiben liegen, bis eine neue Nachricht kommt; der Chat zeigt weiter „denkt“, Stoppen wirkt nicht | „Gehört einem Profil“ und „gerade nicht feststellbar“ trennen, beim zweiten bald erneut fragen |
| AGENT-N3 (geerbt) | `src/main/agent-inbox/dispatch-plan.ts`, `candidates` | Ein neu angelegtes Profil `assistant` startet auf **alle** schon beantworteten Gruppennachrichten offener Chats zugleich | Ziel übergehen, wenn von dieser Adresse schon eine Antwort mit `replyTo` steht |
| AGENT-N4 (geerbt) | `src/main/agents/runtime.ts:231`; `src/main/ipc/plugins/inbox/agent-chats.ts:107` | Absturz im Versand, Profil antwortet, Profil gelöscht: eine zweite Antwort erscheint. Kein neuer Turn | Fremde Antwort immer im Chat prüfen, nicht aus dem Weltbild ableiten |
| AGENT-N5 | `src/main/agents/runtime.ts`, `wake()`; `src/renderer/src/agent-inbox/agent-work.ts`, `HELD` | Eine Nachricht aus einem geschlossenen Fenster wartet ohne ein Wort im Chat, bei gelöschtem Worktree für immer | Als wartend mit Grund zeigen; fehlt der Ordner, einmal darauf hinweisen. Nicht still den Ordner wechseln (E250) |
| AGENT-N6 (mit AGENT-7) | `tests/unit/main/agents/runtime-worktree.test.ts`; Kopfkommentar in `runtime.ts` | Der neue Test schreibt fest, dass ein Gedanke im geschlossenen Worktree startet; der Kommentar sagt das Gegenteil | Mit AGENT-7 lösen und den Test umkehren |
| AGENT-N7 (für Ticket 75) | `src/main/agents/journal.ts`, `prepared()` | Das `*` in der `.gitignore` würde ein eigenes Profil in Ordnerform vor Git verstecken. Diese Form liest Minimap heute noch nicht | Kriterium in Ticket 75: genau `*` bei Projektagenten zurücksetzen |

Zu AGENT-8 mitnehmen: Wechselt ein Chat zwischen Hauptordner und Worktree, nennt `ownSessions()` nur die letzte Session. Zu AGENT-2 ohne Stufe: Nach dem Ende eines Profils kostet ein zurückgehaltener Gedanke noch einen Turn, auch wenn das Profil schon geantwortet hat.

## Nachprüfung REL-3, REL-4 und REL-7, 25. Dezember 2026

Auf `6e0c2ec4f`, Merges `56e81c72e` und `94a3b0b9e`, je ein Prüfer und ein Gegenprüfer. **Alle drei sind weg, kein neuer P0 oder P1.**

- **REL-3 (P0):** Der echte Befehl des Servers `minimap` geht jetzt durch das echte `turnInputSchema` bis zum Start von Claude, für drei Systeme, gebaut und in Entwicklung (System und Pfade eingesetzt). Der neue Test nimmt den echten Befehl und wird ohne die Behebung rot; `env: never` sperrt den Fehler zusätzlich im Typ. Das Token steht nicht in der Befehlszeile. Nicht geprüft: ein Turn mit echtem Claude, echtes macOS und Windows, die neue E2E-Journey.
- **REL-4 (P1):** Unter jeder eigenen Nachricht steht der Stand als Wort, „Stoppen“ hängt an der laufenden. Nach dem Stoppen kommt genau eine Antwort „Abgebrochen“, danach läuft die nächste Nachricht. Offen: ob Claude in der fortgesetzten Session die abgebrochene Frage noch mit beantwortet, ist ohne echten Lauf nicht belegbar.
- **REL-7 (P2):** Der Name „Minimap“ steht an allen genannten Stellen.

Keine `expect`-Zeile geändert oder entfernt.

Neu, alle P2:

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| AGENT-16 | `src/renderer/src/agent-inbox/lists.ts` | Denkt Minimap, steht der Chat links nicht unter „In Arbeit“, im geöffneten Chat aber schon; ebenso „gescheitert“ und „angehalten“ | `AgentOverview.work` in `inboxLists` geben, mit Test |
| AGENT-17 | `src/renderer/src/composables/use-inbox-timeline.ts:84` | In einem vollen Chat erscheinen Stand und „Stoppen“ unter dem sichtbaren Rand, weil nur eine neue Nachricht ans Ende rollt | wer am Ende steht, folgt auch bei geändertem Stand |
| AGENT-18 | `InboxAgentWork.vue:26`, `src/renderer/src/agent-inbox/agent-work.ts:29` | Jede Zeile rechnet den ganzen Chat: 300 Nachrichten rund 0,2 s, 600 rund 1 s je Änderung (Maschine belastet) | nur die eigene Nachricht rechnen |
| AGENT-19 | `src/main/agent-inbox/search.ts:127` | Die Suche nach „Minimap“ findet die Chats des Agenten nicht, nur „assistant“ (älter) | Namen im Index ergänzen |

**AGENT-10** gilt jetzt auch für `minimap-agents.stop`: ein schreibender Eintrag im Fenstervertrag ohne Operation und ohne Vormerkung. Eine Zeile je für `list`, `changed` und `stop` in der Einordnung genügt.

## Nachprüfung AGENT-1, 25. Dezember 2026

Zwei Prüfer (Grenze und Ausfall, Verlust beim Kürzen) und je ein Gegenprüfer auf `0fea2ea01`. **AGENT-1 (P0) ist weg, beide Ursachen. `a8a26082f` (`pr-369/befunde-agent-fenster`) darf gemergt werden**, mit AGENT-1, AGENT-2, AGENT-6, AGENT-N1 und REL-1.

- Die drei Nachstellungen laufen mit je 1600 Nachrichten und vier Neustarts durch, das Journal bleibt bei rund 0,5 MB. Antworten bis 1 Mio. Zeichen kommen an, auch nach dem Neustart.
- Ein auf dem alten Stand kaputtes Journal ist wieder lesbar: 30 Sessions erhalten, die offene Antwort nachgeholt. Achtmal SIGKILL während des Betriebs: immer lesbar.
- 28 Zufallsläufe mit Neustarts: keine doppelte Antwort, keine fremde Session; ohne Antwort blieb nur, was bei der Zustellung abgelehnt wurde. Alle 40 ruhenden Chats setzen ihre Session fort. Der alte Stand fiel in 3 von 12 gleichen Läufen dauerhaft aus.
- Keine `expect`-Zeile geändert, 25 der neuen Tests sind auf dem alten Code rot. Nicht geprüft: echte App, echter Anbieter, Windows. Ohne Ergebnis blieb eine Probe mit 300 zugleich offenen Antworten aus Steuerzeichen (Zeitgrenze).

Neu durch die Behebung, alle P2:

- **AGENT-20. Zuerst beheben.** Nach Kürzen und Neustart verlieren „gescheitert“ und „abgebrochen“ ihren Grund oder verschwinden ganz. Eine nicht zugestellte Nachricht steht dann ohne Antwort und ohne Stand im Chat; das nimmt einen Teil von REL-4 zurück. Stelle: `pruned` in `src/shared/agents/world.ts`, gelesen von `workOf` in `overview.ts`. Vorschlag: `undelivered` als Kennung mit Grund, dazu Gedanken mit `fault` und Quittungen mit `reason` ohne Texte behalten; Test über `agentWork` nach Kürzen und Neustart.
- **AGENT-21.** Das Kürzen behält die letzten 20 Nachrichten eines Chats ganz oder gar nicht (ab rund 6.900 Zeichen je Antwort: keine). Beginnt der Chat danach eine neue Session, kennt der Agent den Verlauf nicht mehr, und der Nutzer erfährt es nicht. Der erste Prüfer stufte das als P1 ein. Der Gegenprüfer stellte es nur bei bestimmten Größen nach; es braucht viel Verkehr, einen Neustart und eine verlorene Session oder andere Umgebung, und kein Kriterium nennt es. Darum P2, mit E250 aber wichtiger. Vorschlag: den Verlauf aus dem Chat lesen (`AgentChats`) oder von der jüngsten Nachricht an einzeln aufnehmen.
- **AGENT-22.** Nach einem Absturz zwischen Versand und Quittung bei fast vollem Journal gilt eine zugestellte lange Antwort als nicht zugestellt, weil Teil 1 vom Konflikt ausgenommen ist (`agent-chats.ts`, `reply`).
- **AGENT-23.** Zwei zugesagte Regeln zur Session sind ungetestet: `open.size > 0` zu `false` und 128 zu 8 KiB bleiben grün. Fall 0 in `journal.test.ts` braucht unter Last bis 4,6 s bei 5 s Frist und war einmal rot (Ursache nicht belegt); auch ihm 20 s geben.
- **Zu AGENT-8:** Ab einigen Hundert Chats vergisst das Journal Sessions; nach dem Neustart nennt `ownSessions` sie nicht mehr. Mit AGENT-8 lösen: alle je benutzten Kennungen merken.

## Nachprüfung AGENT-3 auf `9fe5d7126`, 25. Dezember 2026

Prüfer und Gegenprüfer. **AGENT-3 ist im Kern weg, der Branch wird aber noch nicht gemergt: AGENT-24 und AGENT-25 sind P1.** Pause, Pause eines Chats und Notstopp halten den mitgelieferten Agenten an, auch nach einem Neustart. In 400 Zufallsläufen startete nichts in einer Pause, jede Nachricht bekam genau eine Antwort. Merge ohne Verlust, keine `expect`-Zeile geändert.

- **AGENT-24 (P1, vom Bau als P gemeldet).** Der Notstopp erreicht einen laufenden Gedanken erst, wenn der langsamste Ordner seine Pause gespeichert hat: 4,4 s, wenn ein Schreibvorgang im anderen Ordner 1,5 s dauert; dieselbe Warteschlange wartet bis zu 10 s auf die Anmeldefrage. Stelle: `emergency()` in `src/main/agent-inbox/delivery-service.ts`. Vorschlag: laufende Gedanken sofort abbrechen und neue Starts im Speicher sperren, bis die Pause steht. Test mit langsamem zweitem Ordner.
- **AGENT-25 (P1, als R gemeldet).** Ist das Journal der Zustellung nicht lesbar, schweigt der Agent, und nichts sagt es: Übersicht „wartet“, keine Zeile, kein Eintrag im Protokoll. Vor der Behebung antwortete er. Schon ein einmaliger Fehler beim Öffnen oder Anhängen genügt bis zum Neustart. Verstößt gegen „Status immer auch als Wort“. Stelle: `paused()` in `src/main/ipc/plugins/inbox/agent-chats.ts`. Vorschlag: angehalten bleiben, aber den Grund getrennt von „pausiert“ melden und unter der Nachricht und im Verzeichnis nennen.
- **AGENT-26 (P2, vom Gegenprüfer von P1 gesenkt).** Ein pausiertes und dann gelöschtes Projektprofil `assistant` hält den mitgelieferten Agenten still, ohne Knopf zum Fortsetzen (`pausable` in `InboxAgentDetail.vue`). Seltener Weg, der Composer nennt die Pause. Vorschlag: den Knopf auch für ihn zeigen.
- **AGENT-27 (P2, als Q gemeldet).** Eine gewöhnliche Pause während des Journalschreibens lässt den schon beschlossenen Turn starten (13 von 80 Zeitpunkten). Der Notstopp greift auch hier. Ein Satz im Kopfkommentar genügt.
- **AGENT-28 (P2).** Wer während der Pause schreibt, sieht unter der Nachricht kein Wort; im Verzeichnis steht „Wartet“ statt „Pausiert“. Mit AGENT-N5 und AGENT-25 lösen.
- **AGENT-29 (P2).** „Anhalten“ und „Kette beenden“ in einem Gruppenchat gelten für Minimap nicht, nachgestellt. Einbeziehen oder als Grenze in Ticket 71 festhalten.

## Nachprüfung REL-6 und REL-8 auf `6457903c8`, 25. Dezember 2026

**Beide weg, darf gemergt werden.** „Claude Code verfügbar“ passt zu dem, was die App weiß; „angemeldet“ wäre bei einer Regel oder Sperre falsch. Zwei Erwartungen folgen E253, gleich streng.

- **AGENT-30 (P2).** Angebot und Knopf „Claude Code anmelden“ stehen auch da, wenn der Nutzer angemeldet ist und eine Regel oder das Konto sperrt. E253 gibt den Wortlaut vor, es ist also eine Lücke der Entscheidung, kein Verstoß. Vorschlag: bei anderem Grund „Claude Code ist in diesem Projekt nicht verfügbar“; das entscheidet der Nutzer.

## Nachprüfung von AGENT-16 bis 19, 25. Dezember 2026

Ein Prüfer und ein Gegenprüfer auf `d1272614b` (`pr-369/befunde-agent-oberflaeche`, Commits `1e2345609`, `e854528e1`, `e136f1b71`, `854f6fc8e`). **Alle vier sind weg**, kein neuer Fehler durch die Commits, keine `expect`-Zeile entfernt. Der Branch enthält auch die Pause (`1fd761b64`, AGENT-3); er wird deshalb **erst mit AGENT-24 und 25** gemergt. Nicht geprüft: die echte App im Browser, ein echter Anbieter, Windows und macOS.

- **AGENT-31 (P2, älter als diese Commits; mit AGENT-N2 lösen).** Beginnt im Hauptordner ein Git-Commit, während der Agent seine Antwort in den Chat schreibt (0,1 bis 0,4 s), kommt die fertige Antwort nicht an, auch nicht nach dem Commit oder einem Neustart. Nachgestellt mit echten Commits: 42 von 42. Der Nutzer sieht „gescheitert · Nicht bestätigt“, der Text steht nur noch im Journal. Kommt die Sperre erst nach dem Schreiben, steht die Antwort im Chat und gilt trotzdem als gescheitert. Commits in einem Worktree schaden nicht. Stelle: `src/main/ipc/plugins/inbox/agent-chats.ts:98-128`, `src/main/agents/runtime.ts:246-259`. Vorschlag: vorübergehende Gründe (Sperre, HEAD-Wechsel, `unavailable`, `busy`) nicht als Ende schreiben, sondern mit demselben Schlüssel bald und nach einem Neustart erneut versuchen. Test: Sperre während `reply`, danach genau eine Antwort im Chat; auch der Fall „steht schon im Chat“.
  - Stufe: Der Prüfer sah P1, der Gegenprüfer P2: kurzes Fenster, sichtbarer Fehlschlag, kein Kriterium verfehlt, gleicher Schaden wie AGENT-11 (P2). Es bleibt bei P2.
- **AGENT-32 (P2, Rest von AGENT-16).** Die Zeile der Chatliste und die Suche `status:` kennen den Stand von Minimap nicht: Beim Projektprofil endet die Zeile mit „in Arbeit“ oder „gescheitert“, bei Minimap steht dort nichts. Stelle: `InboxThreadList.vue:71-78` (`factsFor`), `src/main/agent-inbox/search.ts:142-148`. Vorschlag: `agentWorkLines` in `factsFor` mitgeben, für `status:` ebenso oder die Grenze in Ticket 71 festhalten.

## AGENT-10, Nachprüfung auf `0f8bc28a2c40a765e48a7b9264dff4066f3c1252`, 25. Dezember 2026

**AGENT-10 ist weg, mergebar nach `pr-369/stand-m2`** (`pr-369/befunde-agent-einordnung`, drei Dokumente auf 2647a1036). Die zwei Einträge und das Ereignis von `minimapAgents` sind eingeordnet, agents-actors-and-personas/78 löst sie mit eigenem Kriterium auf, app-rahmen/132 nennt 78 jetzt im Kopf (damit auch der erste Teil von PLAN79-13). Kein Kriterium gelockert. Der Merge ist richtig: Es gilt die Fassung nach E266, die alte mit „samt ihren Worktrees“ ist nicht zurückgekommen, und `whiteboards/13` blieb Blocker. Ohne Konflikt mit `pr-369/einordnung-79`. 622 Regeltests grün.

## Nachprüfung `pr-369/befunde-agent-alles` auf `0a9e345dfaebfc3bfd31c7ae0dfe64ed531103ec`, 25. Dezember 2026, 15:47 UTC

**Hält wegen AGENT-35 (P1).** Zwei Prüfer, alles Folgende nachgestellt.

Weg: AGENT-3, AGENT-24 (400 Zufallsläufe der Laufzeit, 120 über die echte Zustellung: nichts startet in der Pause, je Nachricht genau eine Antwort, kein falsches „ok“), AGENT-N3, N4, 16 bis 19. Gegenprobe: 33 der neuen Fälle rot ohne die Behebung. AGENT-25 und AGENT-N2 sind im gemeldeten Fall weg; ihr Rest ist AGENT-35. 622 Regeltests grün.

### AGENT-35 (P1, owner improvement): Öffnet das Fenster während eines Commits, antwortet der mitgelieferte Agent nicht mehr, und nichts sagt es

- **Regel:** Der Agent antwortet auf jede Nachricht oder nennt als Wort, warum nicht; ein vorübergehend gesperrter Ordner wird von selbst erneut versucht.
- **Stelle:** `src/main/ipc/plugins/inbox/agent-chats.ts` (`paused`, `halt`), `src/main/agent-inbox/delivery-service.ts` (`journalFailed`, `EnvironmentDelivery.engine`), die drei Abos der Zustellung: `src/main/ipc/plugins/inbox/parts.ts:214` (`watchInbox`), `background.ts`, `src/main/ipc/routes/inbox.ts:75` (`followDelivery`).
- **Beleg:** Mit echtem `git commit -am` und einem pre-commit-Hook von 2 s: Das Fenster öffnet währenddessen, `writable()` nennt keinen Stamm, niemand abonniert die Zustellung. Danach zwei Nachrichten: 0 Turns, „wartet“ ohne `halted`, nichts im Protokoll, bis das Fenster neu geladen wird oder eine Aktion `followDelivery` ruft. Auf 4a3d793fd antwortet der Agent in derselben Probe, also durch die Behebung von AGENT-3 neu; E279 greift nicht. Eng ist der Auslöser: das erste Öffnen des Ordners seit dem Start der App, und nur `commit -a` und `commit <pfad>` halten die Sperre über den ganzen Hook. Variante: Kommt die Sperre zwischen `writable` und `openDelivery`, bleibt der Agent mit genanntem Grund bis zum Neustart der App angehalten.
- **Vorschlag:** Das Abo nach `unavailable` von selbst nachholen (wie `retry.ts` für die Laufzeit), ein vorübergehend nicht geöffnetes Journal erneut öffnen, und „die Zustellung kennt den Ordner nicht“ als eigenen Grund in `AgentHalt` melden. Alle drei Abos prüfen. Test in `agent-lock.real-git.test.ts` mit echter Zustellung; heute setzt er `journalAvailable: true` fest und verdeckt den Fehler.

Offen, P2: AGENT-31 (nicht aufgenommen: Sperre vor oder während `reply` ergibt `answer-unconfirmed`, die Antwort erscheint nie im Chat), AGENT-33, AGENT-34 (als Nächstes: Hängt die Anmeldefrage, beginnt rund 3 s nach dem Notstopp noch ein Turn eines Projektprofils und wird 1 ms später abgebrochen; Vorschlag: in `emergency()` sofort abbrechen, `hasCapacity` und `launch` an `stopping` binden).

Geänderte Erwartungen: keine; ein Argument `first: true` entfiel mit dem Feld im Port.

## Nachprüfung `pr-369/befunde-komplex-agent` auf `d7232cc71f209a26b8f73d17292a4c29279be1bb`

Umfang: a69807198 und b21d7680a. Ein Prüfer, ein Gegenprüfer.

**Urteil: hält wegen AGENT-36 (P1).** Alles andere ist in Ordnung:

- **QUALITAET-2** für `collect`, `apply` und `InboxAgentWork.vue` ist weg; mit den alten drei Dateien meldet `fallow health` sie wieder.
- **REL-11** ist weg: Inbox und Gedanke lesen über denselben Leser.
- Verhalten gleich: zusammen 100.000 Ereignisfolgen alt gegen neu, `apply` mit 240.000 Zeilen. Einzige Abweichung ist die angesagte: Eine fremde Session beim Fortsetzen endet als `unclear`. Kein Anbieter erreicht sie (Claude und Gemini nachgestellt, Codex und Ollama gelesen).
- Keine `expect`-Zeile, Ausnahmeliste oder Schwelle geändert, 622 Regeltests grün.

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| AGENT-36 | P1 | improvement | `docs/architecture.md:314` und der Absatz „Geprüfter Client im Port“: Mehr Laufzeit gehört nicht in einen Port | `src/main/ports/turn-reader.ts:33-71`: `readTurn` ruft den Port auf, führt Zustand, fängt Würfe und entscheidet fachlich über das Ende. Kein Werkzeug prüft das. Ohne Wirkung für den Nutzer | nach `src/shared/` legen und den Strom übergeben statt des Ports; ein Wurf beim Start muss weiter als `unclear` enden. Den Ort in agent-harness/13 nachziehen |

Verworfen: fehlender Test für einen Fehlschlag mit verworfener Session (Lücke stimmt, die behauptete Folge nicht). Nicht geprüft: CRAP mit gemessener Abdeckung.

**AGENT-37 (P2, owner improvement, auch auf `main`, kein Halt):** *Regel, docs/architecture.md, Tabelle „Hauptprozess“: In `src/main/ports/` stehen nur Schnittstellen und Daten.* Gemeldet beim Beheben von AGENT-36, am Code nachgelesen: `settledLongAgo` (`interaction-store.ts`), `toChoices` und `storedProfile` (`session-choices.ts`), `ruleKeeps` (`file-watcher.ts`). Ein Ticket für alle.

## Nachprüfung AGENT-35 und AGENT-36 auf `1fbc82dbc72908753cc51f36dc00811f52947cc9`

Prüfer und Gegenprüfer mit echtem Git und echten Dateien. **Beide weg, QUALITAET-2 (Agent) ebenso. Mergebar für `pr-369/stand`.** `readTurn` liegt in `src/shared/turn-reader.ts`, Verhalten in 40.000 Zufallsfolgen gleich. Nach der Sperre antwortet der Agent je Nachricht genau einmal, 14 Zeitpunkte für das Ende der Sperre, nie zwei Schreiber, nach dem Schließen keine Anfrage mehr. Neue Tests gegen den alten Code: 8 rot. Keine Erwartung gelockert. Keine Funktion über der Schwelle, `instancesFor` reißt sie mit gemessener Abdeckung nicht. 622 Regeltests, Typprüfung der E2E grün. Nicht geprüft: laufende App, echter Anbieter, Windows, macOS.

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| AGENT-38 | P2 | improvement | Nach einem Notstopp startet nichts (Kopf von `delivery-follow.ts`) | Notstopp aus anderem Projekt oder Tray, während ein Ordner auf die Sperre wartet; öffnet dann `followDelivery` den Stamm direkt, startet der nächste Turn. Nachgestellt | wartende Einträge beim Notstopp merken und in `subscribe` abgleichen |
| AGENT-39 | P2 | improvement | Ein Status steht immer auch als Wort | Sperre schon vor dem Öffnen (liegen gebliebenes `index.lock`): `overview` leer, Senden `unavailable` ohne Ursache. Kein Kriterium verlangt den Grund für einen noch nicht geöffneten Ordner; keine angenommene Nachricht bleibt liegen, der Text bleibt im Feld | Grund am Feld nennen |
| AGENT-40 | P2 | improvement | Der Status stimmt | `ask()` ruft `changed` nur bei der Absage; „Angehalten“ steht nach der Sperre noch 3 bis 6 s. Antworten leiden nicht | nach `waiting.delete(entry)` melden |
| AGENT-41 | P2 | improvement | Eine Zusage hat einen Test, der ohne sie rot wird | Ohne `waiting.has(entry)` oder `asking` bleiben 8 von 8 Tests grün | Antwort im Test verzögern, `dispose()` während der Anfrage |
