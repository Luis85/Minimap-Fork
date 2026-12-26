# Restarbeit der Sitzung Improvement

Endstand 26. Dezember 2026, 09:50 UTC. Die Sitzung wird archiviert; die offenen Reste gehören zu Paket 02 (Branch `paket/02-offene-fehler`). Diese Datei trägt, was bisher nur auf dem Rechner der Sitzung lag: die Befunde der Prüfer mit Belegen und die vorbereiteten Aufträge. Sie ist kein Ticket und entscheidet nichts. Pfade unter `/tmp/claude-0` in den Texten gibt es auf anderen Rechnern nicht; was sie enthielten, steht hier, soweit es zu offener Arbeit gehört.

Vor dem Bauen am aktuellen Code prüfen, ob ein Befund noch besteht: Diese Liste ist eine Momentaufnahme.

Basis für alles ist `pr-369/stand-m3`. Regeln für Schreiber stehen in `.claude/skills/factory/writer-rules.md`.

## Branches

„Geprüft“ heißt: ein unabhängiger Agent hat versucht, die Behebung zu widerlegen. „Konflikt“ ist eine Merge-Probe gegen `pr-369/stand-m3` auf `91b2c11fb0`.

| Branch (`pr-369/…`) | Commit | Inhalt | Stand | Geprüft | Konflikt |
| --- | --- | --- | --- | --- | --- |
| `befunde-akten-gesamt-3` | `7c597c1230` | M2-86, M2-96, REL-153, AG-1 bis AG-5 | fertig, beim Review M2 | ja; M2-96 (nur die Zahl im Regeltest) nein | `docs/architecture.md` |
| `befunde-zugriff-fenster` | `f853f10c1c` | REL-148, REL-149, REL-152 | fertig, beim Review M2 | ja; Commit `861c928368` („Alle beenden“) nein | keiner |
| `befunde-rel-155` | `213188efa8` | REL-155 | fertig, beim Review M2 | ja | keiner |
| `befunde-rel-146` | `756df08817` | REL-146, REL-150 | fertig, ganz in `befunde-akten-gesamt-3` enthalten; einzeln nicht mehr nötig | ja | `src/main/pull-requests/files.ts` |
| `befunde-ticket-kopf-4` | `8772de7ebf` | workflow-board/92, TK1 bis TK7; enthält `befunde-kit-schreiben` bis `-4` | hält: M2-97, M2-98 (P1), M2-99 bis M2-104, TK8 bis TK10 (P2) | ja | `docs/architecture.md` |
| `befunde-rel-154b` | `cfeb3e9fb2` | REL-154 (P0) mit Rest zu native-pull-requests/35 | gebaut, `liefern`, `quality:change` und 1420 Regeltests grün; es fehlt die Prüfung, danach zwei P2 (rel-154c) | nur der erste Teil (`60a553ed58`) | keiner |
| `befunde-release-texte-3` | `21e21fa221` | REL-140 bis REL-145, RT1 bis RT5 | gebaut, `liefern` grün bis auf den root-Test, `quality:change` und 1420 Regeltests grün; es fehlt die Prüfung von RT4 und RT5 | RT4, RT5 nein | keiner |
| `befunde-akten-rumpf-zahlen` | `cfd00caaa3` | AG9, AG10, freier Teil von native-pull-requests/36 und 37 (M2-37, M2-38) | halb: Der Rest nach E306 und E307 fehlt (Auftrag unten). Drei Regeltests rot, das ist M2-96: `befunde-akten-gesamt-3` hineinmergen | nein | keiner; mit `befunde-akten-gesamt-3` nur `docs/architecture.md` |
| `befunde-agent-gruende-4` | `b8f923c7fe` | agents-actors-and-personas/71: AG1 bis AG5, M2-24, M2-26 | offen: Rest von AG1 (AG6), AG7, AG8 (Auftrag unten); noch keine Lieferprüfung auf stand-m3 | ja | `src/main/agents/journal.ts` |

Der „root-Test“ ist `tests/unit/main/explorer/file-list.platform.test.ts` („zählt die Ordner, die sich nicht lesen lassen“). Er ist nur rot, wo die Tests als root laufen.

## Nicht begonnen

- dateien/98 (P0): erst nach oberflaechen-architektur/23.
- dateien/99 (P0): laut Rahmen-Sitzung frei, Auftrag unten.
- AG-6b (native-pull-requests/29) zusammen mit M2-87 bis M2-91: gleiche Dateien wie 36 und 37, darum danach.
- REL-139 (agenten-zugriff/69), M2-92 bis M2-95, M2-39 (Rest), M2-55 und M2-56, REL-159 bis REL-162, REL-147 (Rest) und ZF1.
- Kit-Schreiben 5: Köpfe über 40.000 Token beim Schreiben ablehnen, Lesen unverändert, Datei bytegleich, der Nutzer sieht den Grund; ebenso `MAX_RELEASE_TOKENS`; KIT-24 neu messen.
- REL-151: erst nach dem Merge mit dem App-Rahmen.
- M2-27, M2-28, AGENT-13, KIT-18, KIT-29, MCP41-6, AGENT-27, AGENT-37, REL-12, AGENT-N7; Lücke in der Sperre von `scripts/lib/file-lock.mjs`; `alreadyLinked` bei unlesbarer Kopie.

## REL-154, Reste (rel-154c), Branch `pr-369/befunde-rel-154b`

### 1. P2 · src/main/pull-requests/records.ts, ticketLines (kept.toSpliced(last + 1, 0, ...added) und das Filtern je Zeile)

Ein hinzugefügtes Ticket wird direkt hinter die letzte Ticketzeile geschoben, vor deren eingerückte Folgezeilen. Die Erläuterung des alten Tickets hängt danach am neuen. Beim Entfernen oder Umordnen bleibt die Folgezeile ebenso ohne ihr Ticket stehen. Kein Text geht verloren, aber die Akte ordnet ihn falsch zu. Vorher wurde der Text ganz gelöscht.

Beleg:

~~~text
Eigener Test mit writeRecord/parseRecord: '- `x/issues/1.md`\n  gehört zu 1\n\nEnde', Tickets [1] zu [1,2], ergibt '- `x/issues/1.md`\n- `x/issues/2.md`\n  gehört zu 1\n\nEnde'. Umordnen von [1,2] zu [2,1] sammelt 'eingerückter Text' und 'Text 2' vor der Liste.
~~~

### 2. P2 · src/renderer/src/pull-requests/edits.ts, withoutSent; src/renderer/src/composables/use-pr-edits.ts, save

Falsche Frage ohne fremde Änderung: Wer Tickets ändert, speichert und während des Speicherns in der Beschreibung weitertippt, bekommt danach die Karte und 'Datensatz außerhalb geändert'. Der Kern hat nur den Abschnitt '## Tickets' in die Beschreibung geschrieben; die Eingabe beruht aber auf dem geschickten oder alten Text statt auf dem gespeicherten. 'Behalten' löst es ohne Verlust. Das Zeitfenster ist kurz. Vor der Änderung ging das Weitergetippte still verloren, es ist also insgesamt besser als vorher.

Beleg:

~~~text
Komponententest über dem echten Dienst, ohne jede Änderung außen: Ticket .scratch/a/issues/01-csv.md eintragen, Formular absenden, bei store.saving === true 'Export neu, weiter' tippen. Danach Karte 'Beschreibung Offen Basis Export / Eigene Fassung Export neu, weiter / Andere Fassung Export ## Tickets - `.scratch/a/issues/01-csv.md`' und Meldung 'Datensatz außerhalb geändert. Vor dem Speichern eine Fassung wählen.' Ebenso, wenn die Beschreibung mitgespeichert wurde. Nach Behalten und Speichern enthält die Datei beides.
~~~

## Ticket-Köpfe (TK8 bis TK10), Branch `pr-369/befunde-ticket-kopf-4`

### 1. P2 · src/shared/workflow/status-line.ts, sunsetReasonInText (über startLines) gegen withSunsetReason (über statusSource); aufgerufen in featureInfo, src/shared/workflow/markdown.ts

Leser und Schreiber des Grunds suchen an verschiedenen Stellen. Steht die Statuszeile einer `spec.md` erst in einem Abschnitt (von diesem Diff ausdrücklich unterstützt), schreibt Minimap den Grund dort direkt darunter und liest ihn danach nicht mehr. Dialog und Board zeigen dann nur „Eingestellt.“ statt „Eingestellt. Grund: …“. Rückschritt gegenüber 3b8912f1c8 und 862735cb8b, kein Test deckt ihn ab.

Beleg:

~~~text
s = setSunset('# A\n\nIntro\n\n## Stand\n\n**Status:** active\n\nMehr\n', 'Zu teuer') ergibt auf allen drei Ständen '…## Stand\n\n**Status:** sunset\n**Sunset reason:** Zu teuer\n\nMehr\n'. featureInfo('a', s).sunsetReason: 3b8912f1c8 'Zu teuer', 862735cb8b 'Zu teuer', Endstand ''. `sunset` ist überall true. Im Zufallstest 1209 Treffer.
~~~

### 2. P2 · src/shared/workflow/status-line.ts, withoutNewStatusLine; aufgerufen aus withFormerStatus (reopenTicket, restoreTicket) in src/shared/workflow/markdown.ts

„Wieder öffnen“ und „Zurückholen“ entfernen auch eine Statuszeile, die ein Mensch oder Agent selbst geschrieben hat, sobald irgendwo im Text ein Satz mit `Status:` steht und kein alter Status gemerkt ist. Das Ticket hat danach gar keinen Status statt `needs-triage`, oder es bleibt eine leere Zeile `**Status:**`. Der Kommentar an reopenTicket sagt, ohne Erinnerung entscheide wieder ein Mensch, statt dass ein Agent das Ticket ungeprüft umsetzt. Ein leerer Status zählt aber nicht als Triage (`inTriage` in board.ts), diese Sperre entfällt also. Auf 3b8912f1c8 und 862735cb8b kam `needs-triage`. Tickets mit Text zwischen Titel und Statuszeile (`**What to build:**`) und dem Satz erst danach trifft es nicht. Am Text allein ist der Fall nicht von Minimaps eigener Zeile zu unterscheiden; der Schreiber nennt diese Folge nicht.

Beleg:

~~~text
reopenTicket('# A\n\n**Status:** resolved\n\nText\n\n## Stand\n\nStatus: Die Datenbank ist migriert\n', ''):
862735cb8b und 3b8912f1c8: '# A\n\n**Status:** needs-triage\n\nText\n\n## Stand…'
Endstand: '# A\n\nText\n\n## Stand\n\nStatus: Die Datenbank ist migriert\n'

reopenTicket('# A\n\nStatus: Die Datenbank ist migriert\n\n**Status:** resolved\n\nText\n', ''):
862735cb8b: '…\n\n**Status:** needs-triage\n\nText\n'
Endstand: '…\n\n**Status:** \n\nText\n'
~~~

### 3. P2 · src/shared/workflow/status-line.ts, sourcesOf / isSentence (Commits bb8133640a und 14ee4f2ff1)

Eine Zeile wie `Status: stabil, seit Mai` in einem fremden Abschnitt (`## Server`) gilt wieder als Statuszeile des Tickets, wenn es sonst keinen Status hat. Status ändern oder Einstellen überschreibt dort das Wort des Nutzers. Auf 862735cb8b blieb die Zeile unberührt, und Minimap setzte die eigene unter den Titel. Der Auftrag verlangt wörtlich „direkt unter dem Titel, vor der ersten weiteren Überschrift“. Der Schreiber legt die Abweichung offen und begründet sie mit vier echten Tickets, die ihren Status erst in einem Abschnitt tragen. Seine Angabe, das sei „wie auf 3b8912f1c8 und 862735cb8b“, stimmt aber nur für ein einzelnes Wort. Mit Notiz nach Komma oder Punkt oder mit Datum ist es gegenüber 862735cb8b neu; auf 3b8912f1c8 war es ebenso.

Beleg:

~~~text
t = '# A\n\nIntro\n\n## Server\n\nStatus: stabil, seit Mai\n'
862735cb8b: status ''; changeStatus auf ready-for-agent: '# A\n\n**Status:** ready-for-agent\n\nIntro\n\n## Server\n\nStatus: stabil, seit Mai\n'
Endstand: status 'stabil'; changeStatus: '# A\n\nIntro\n\n## Server\n\nStatus: ready-for-agent, seit Mai\n'; setSunset(t, ''): '…## Server\n\nStatus: sunset, seit Mai\n'
~~~

## Agenten-Gründe (AG6 bis AG8), Branch `pr-369/befunde-agent-gruende-4`

### 1. P2 · src/main/agent-inbox/delivery-service.ts, EnvironmentDelivery.profileSeen: `if (this.watch) this.profiles.seen(id, there)`

Rückschritt gegenüber e84df3a382: Solange die Zustellung einen schon bekannten Ordner nicht verfolgt (alle Fenster zu, dann wieder geöffnet, Abo fragt noch nach dem Stamm), wird ein gesehenes Profil verworfen statt gemerkt. Vorher merkte sich profile-watch es immer, und der erste Scan nach dem Öffnen meldete die Abweichung. Jetzt ist der erste Scan gleich dem letzten vor dem Schließen, niemand meldet das Verschwinden, und der Agent ruht wegen eines Profils, das es nicht mehr gibt. Die wartende Nachricht fehlt auch in der Übersicht. Genau die Regel von AG1.

Beleg:

~~~text
Eigener Test über echter Zustellung, echtem Leser, inboxAgentChats und Laufzeit: Nachricht veröffentlicht, Fenster zu, Profil entsteht, Fenster auf (die Frage der Zustellung nach dem Stamm dauert im Test künstlich 40 ms), nach 20 ms Profil weg, dann 48 h ohne Ereignis. Endstand b8f923c7fe: {"posted":true,"turns":0,"work":{..."status":"waiting","brain":true}}, nach einer Übersicht weiter turns 0, gleich welche Seite zuerst öffnet. Mit src von e84df3a382: turns 1, work running. Dazu direkt über dem Aufbau von agent-profile-seen.test.ts (Abo beenden, Profil entsteht, isOwn false, Profil weg, Abo neu, 48 h): Endstand 'expected "vi.fn()" to be called with arguments: [ /projects/demo ], Number of calls: 0', alter Stand grün. Naheliegender Auslöser, nur gelesen: Ein Commit beim Öffnen weist zuerst das Abo ab, der Agent findet den Stamm kurz danach und liest das Profil, bevor das Abo ihn erneut hat. In den Zufallsfolgen ohne diese Verzögerung trat es nicht auf.
~~~

### 2. P2 · src/main/ipc/plugins/inbox/agent-chats.ts, unreadableOf (mit stillPending in src/main/agent-inbox/checkpoint.ts)

Eine Nachricht, die ein Projektprofil mit der Kennung des Agenten schon beantwortet hat, steht nach dem Entfernen des Profils als wartend mit delivery-waiting da, sobald ihr Chat gehalten ist. Sie bleibt in pending (coordinator.acknowledge ruft nur der Agent selbst), und unreadableOf prüft anders als der lesbare Zweig nicht, ob sie beantwortet ist; das Journal des Agenten kennt sie nicht. Der Grund ist falsch: Nichts wartet dort. Vor diesem Diff stand nichts da.

Beleg:

~~~text
Über echtem Koordinator, Zustellung und Laufzeit: Profil da, Nachricht, Antwort unter agent:assistant veröffentlicht, Profil weg, dann thread.md gehalten. Endstand: vorher kein work; gehalten: "work":[{...,"state":"queued","halted":"delivery-waiting"}]; nach der Freigabe wieder kein work und turns 0. Mit src von e84df3a382 bei derselben Folge: gehalten ohne work. Am Port chats.open über echten Dateien ebenso: before [], during [{unreadable:true, environment}], after [], für Ordner, thread.md und Quellnachricht.
~~~

## Journal der Zugriffe (JZ1 bis JZ4), Branch `pr-369/befunde-zugriff-fenster`

### 1. P2 · src/main/app/access-parts.ts: accessWriter und store (Weg settings.set über src/main/ipc/routes/settings.ts)

NEU DURCH DEN MERGE. settings.set mit einem unbekannten Client (oder einem Client in fremder Umgebung) schreibt „erteilt/gehoben“ ins Journal und den Eintrag in settings.json, obwohl nichts gilt. Das verletzt Regel 1 (keine Zeile) und Regel 5 (Journal stimmt mit dem überein, was gilt). Das Register prüft knows, dieser Schreiber nicht. In Elternteil 2 war die Zeile wahr, weil die Stufe galt; Elternteil 1 speicherte den Eintrag wirkungslos, hatte aber kein Journal. Zugriff entsteht keiner. In src/renderer ruft niemand settings.set mit agentApiAccess auf, der Weg ist also nur über den Kanal erreichbar. Vorschlag: in store jede neue oder höhere Stufe unbekannter Clients vor dem Schreiben herausnehmen.

Beleg:

~~~text
Direkter Test auf d9c911446f mit setAccess({U: {'client:geist': 'control'}, '/anderswo': {<gültiger Client von U>: 'control'}}): Liste {"grants":[],"requests":[]}, Journal ["granted","client:geist","control","settings","U"] und ["granted","client:<id>","control","settings","/anderswo"], beide Einträge in settings.json. Auf d3043e4d8e dieselben Zeilen, dort steht geist mit control in der Liste. 927 von 3.000 Folgen. Der unveränderte Test „der allgemeine Kanal der Einstellungen, der am Register vorbeiführt“ in tests/unit/main/app/grant-journal.test.ts schreibt das alte Verhalten fest: Er startet ohne Token und erwartet die Zeile für client:abc.
~~~

### 2. P2 · src/main/agent-api/grant-journal.ts: foundAtStart, aufgerufen in src/main/app/access-parts.ts (journal.start)

NEU NUR NACH DEM WORTLAUT VON REGEL 1. Ein von Hand in settings.json eingetragener unbekannter Client bekommt beim Start die Zeile „erteilt, außerhalb von Minimap geändert“, obwohl die Stufe seit dem Merge nicht gilt. Ich halte die Zeile für gewollt: Das Journal soll Erschlichenes sichtbar machen, und beim Start sind die Tokens noch nicht geladen. Unterdrückte man sie, fehlte sie auch für echte Clients bei unlesbarer Token-Datei. Zu entscheiden ist, ob Regel 1 hier eine Ausnahme bekommt.

Beleg:

~~~text
Direkter Test auf d9c911446f: client:hand mit control in settings.json, Neustart, Liste leer, Journal ["granted","client:hand","control","outside","U"]. 441 von 3.000 Folgen. Der Test „das Fenster liest, was außerhalb von Minimap geändert wurde“ erwartet diese Zeile für client:evil. Elternteil 2 schreibt dieselbe Zeile, dort galt die Stufe.
~~~

### 3. P2 · src/main/agent-api/access-register.ts: preGrantRevoked in storedRecords, preGrantOf und revoke

SCHON IN BEIDEN ELTERN, nicht durch den Merge. Nach „Beenden“ einer vorab erteilten Stufe bleibt der Eintrag bis zum Neustart gesperrt. Hebt settings.set denselben gültigen Client danach wieder, steht „erteilt“ im Journal (nur Elternteil 2 und Merge) und in der Datei, die Liste bleibt leer. Ein weiteres „Beenden“ oder „Alle beenden“ nimmt den Eintrag nicht heraus, und nach dem Neustart gilt die Stufe. Erreichbar nur über settings.set.

Beleg:

~~~text
Folge auf dem Merge: Vorab erteilen control, Beenden, settings.set control ergab Liste [] und token list off, Datei control. Folge #2275: Nach erneutem Beenden steht der Eintrag weiter in settings.json. Die Bedingung findSlot(...)?.preGrantRevoked steht in 81951667f2 und d3043e4d8e.
~~~

### 4. P2 · src/main/app/access-parts.ts: accessWriter, src/main/agent-api/grant-journal.ts: storing und stored, src/main/settings/settings.ts: change

SCHON IN ELTERNTEIL 2. War settings.json beim Start unlesbar und setzt danach ein settings.set den gleichen (leeren) Wert, trägt das Journal die alten Stufen als beendet ein, die Datei wird aber nicht geschrieben. Stellt der Nutzer die alte Datei wieder her, heißen die alten Stufen beim nächsten Start „außerhalb geändert“ oder „Weg unbekannt“.

Beleg:

~~~text
4 von 3.000 Folgen auf dem Merge (etwa #252 und #1100), auf d3043e4d8e 1 von 1.200. grant-journal.ts und settings.ts kommen unverändert aus Elternteil 2.
~~~

### 5. P2 · src/main/agent-api/access-register.ts: revokeAllIn über overview

SCHON IN ELTERNTEIL 1. „Alle beenden“ nimmt gespeicherte Stufen unbekannter Clients nicht heraus. Ist die Token-Datei in diesem Lauf unlesbar oder noch nicht geladen, sind alle Clients unbekannt: Die Stufen bleiben in settings.json und gelten nach einem Start mit lesbarer Token-Datei wieder. Elternteil 2 nahm sie heraus. Die Liste im Fenster ist in dem Moment leer.

Beleg:

~~~text
Folge #14 auf d3043e4d8e: nach „Alle beenden“ ist die Datei leer, auch für unbekannte Clients. Auf dem Merge bleiben die Einträge stehen und entsprechen damit dem Modell. Ursache ist der Filter knows in preGrantedRecords aus 81951667f2.
~~~

## BOARD67-14 und Nachbarn

### 1. P2 · src/main/agent-api/board/handlers.ts, overLimit und Kommentar darüber; src/shared/agent-api/operations/work-with-the-board.ts, board.create-ticket (Beschreibung und Kommentar an revision)

Der Kommentar 'Ein Feature über der Grenze der Features kommt hier nie an' stimmt nicht. (a) Rückschritt im Wettlauf: Kommt zwischen erstem Lesen und Lesen nach dem Anlegen ein Feature dazu, fällt das eigene Feature über die Grenze. Die Antwort hat dann weder revision noch overLimit; vorher stand overLimit: true. (b) Schon vorher so: Ein Feature, das im Hauptordner über der Grenze liegt, aber aus einem Worktree auf dem Board steht, wird nicht mit not-found abgelehnt, sondern bekommt ein Ticket, ebenfalls ohne revision und ohne overLimit. Folge: Der Agent erfährt nicht, dass das Board das Ticket weglässt und er es dem Menschen sagen soll. Das Ticket selbst ist richtig angelegt, nichts geht verloren. Dass der entfernte Zweig erreichbar war, prüft kein Test.

Beleg:

~~~text
Wegwerf-Test durch boardGate mit echten Dateien. Wettlauf (500 Features, beim createExclusive entsteht 'a-neu'), Feature f1500: neu {ticket: .scratch/f1500/issues/03-neu.md, number: 03, worktreesKnown: false}; mit handlers.ts aus 273a7d777 dasselbe plus overLimit: true. Worktree-Fall (501 Features im Hauptordner, f1500 auch im Worktree): neu und alt gleich {ok: true, ticket: .scratch/f1500/issues/02-neu.md, worktreesKnown: true}, ohne overLimit und revision; die Datei liegt im Hauptordner.
~~~

### 2. P2 · src/main/workflow/board.ts, numbersKey (gefragt wird nur der Hauptordner)

Schon vorher so, kein Rückschritt: Zeigen zwei Features nur im Worktree auf denselben Ordner, oder führen ihre Verweise im Hauptordner ins Leere oder nach draußen, während sie im Worktree gültig sind, dann haben zwei gleichzeitige Bugs aus Prüfungen verschiedene Schlüssel und bekommen in demselben Ordner dieselbe Nummer. Die Regel 'nie eine doppelte Nummer' gilt hier also nicht. Sehr seltene Lage, die Dateien bleiben beide erhalten (verschiedene Namen).

Beleg:

~~~text
createTicket mit review für 'eins' und 'zwei' gleichzeitig, Worktree mit .scratch/eins und .scratch/zwei als Verweise auf docs/eins, je 100 Läufe. Verweise nur im Worktree: neu 99 und 100 von 100 (zwei Reihen), alt 100. Verweise im Hauptordner ins Leere: neu 100, alt 100. Verweise im Hauptordner nach draußen: neu 100, alt 100. Mit wortwörtlichem Schlüssel wie in 1ebc12e5f die ersten zwei Lagen ebenso 100 von 100.
~~~

## Reste aus der Prüfung `wu4oorb73`

### 1. P2 · src/main/pull-requests/index.ts, interaction/saveRecord (unpair setzt nur platform) mit recordItem in src/main/pull-requests/state.ts

Wird die Kopplung eines Pull Requests gelöst, dessen Merge Minimap nur aus dem Abgleich kennt, gilt er danach wieder als offen und lässt sich neu freigeben und ändern. Bei GitHub ist das der Normalfall, weil die App den Merge dort nie in die Akte schreibt. Die Basis hielt ihn mit local_merged_at als gemergt fest. Der Knopf zum Lösen erscheint in PrRemote.vue auch bei gemergten Pull Requests. Der Schreiber führt den Fall selbst als offene Frage; Kriterium 4 von Ticket 31 lässt sich für beide Lesarten anführen. Das braucht eine Entscheidung, zumal mirror-stays.test.ts das neue Verhalten festschreibt.

Beleg:

~~~text
Derselbe Wegwerf-Test auf beiden Ständen: Abgleich nennt #42 als gemergt, Akte mit state open, dann unpair. Neu: 'LOESEN vor true true nach false false undefined', danach 'Stufe ok approve ok'. Basis a2b8b60ca: 'LOESEN vor true true nach true true local_merged_at: 2026-12-25T21:57:36.042Z', danach 'Stufe blocked approve blocked'.
~~~

### 2. P2 · src/main/pull-requests/unread.ts, unreadRecord (Zweig ohne lesbaren Kopf) und looksLikeRecord

Eine beschädigte Akte mit freiem Namen (weder pr-… noch Nummer-…) verschwindet ganz, wenn schema_version nicht mehr lesbar ist: leer, früh abgeschnitten, oder ein Kopf ohne Ende, der die eigene ID nennt. Sie steht weder in der Liste noch im Zähler 'Nicht lesbare Datensätze', und die Oberfläche sagt nichts. Auf der Basis zählte sie wenigstens. isRecordHead erkennt eine Akte an der ID, der Zweig ohne Kopf fragt die ID nicht. App und Skills vergeben solche Namen nicht, das Schema erlaubt sie.

Beleg:

~~~text
scan mit .minimap/pull-requests/export.md. Neu: '' -> invalid 0 liste 0; '---\nschema_v' -> invalid 0 liste 0; '---\nid: export\ntitle: Export\nstage: design\n' -> invalid 0 liste 0. Basis a2b8b60ca: dreimal invalid 1 liste 0. Im Zufallstest fehlten so 137 von 5.000, alle frei benannt.
~~~

### 3. P2 · src/main/pull-requests/files.ts, Zeilen 177 und 179 (recordText)

Zwei Kommentare sind durch diesen Diff falsch: 'Mit einem NUL gälte die Datei als binär, und die Akte verschwände aus der Liste' und 'Eine Akte, die sich nicht wieder läse, verschwände aus der Liste'. Eine solche Akte steht jetzt als nicht lesbarer Eintrag in der Liste. CLAUDE.md verlangt, den Kommentar im selben Commit zu ändern.

Beleg:

~~~text
Beide Zeilen stehen unverändert in 03d18f729. Der Zufallstest zeigt Akten mit Binärdaten als 'unread:unreadable' und mit zu großem Kopf als 'unread:too-large' in der Liste.
~~~

## Offene Fragen der Schreiber

### ticket-kopf

- Zur Kenntnis: Der verlangte Merge von origin/pr-369/stand-m3 (5174f29099) hatte zwei Konflikte. In src/main/pull-requests/files.ts habe ich beide Importe behalten. In docs/architecture.md stammt der Absatz zur CLI aus diesem Branch und der zu „Kern ohne Fenster“ aus stand-m3, weil jede Seite nur einen davon ergänzt hatte.
- Soll ein einzelnes fremdes Wort in einem späteren Abschnitt Text sein, etwa „Status: stabil“ unter „## Server“? Hat die Datei sonst keinen Status, gilt es weiter als Statuszeile (wie auf 3b8912f1c8 und 862735cb8b). Beim Einstellen des Features wird daraus „Status: sunset“, und „stabil“ kommt beim Wiederbeleben nicht zurück. Das wörtlich nach dem Auftrag zu ändern kostet 4 echten Tickets ihren Status oder verlangt andere Erwartungen in markdown.property.test.ts.
- Soll ein Ticket, dessen Status nur ein Satz ist („Status: In progress“), beim Wiederbeleben eines Features wieder offen werden? Beim Einstellen entsteht kein `sunset_from`, weil das Ticket keinen lesbaren Status hat, also bleibt es danach auf `wontfix`. Auf 3b8912f1c8 kam „In progress“ zurück; seit dem vorigen Bündel nicht mehr. Der Text selbst bleibt stehen. Tickets ganz ohne Status verhalten sich schon immer so. Das habe ich am Code gelesen (apply-change.ts, `revive`), nicht eigens getestet.
- Soll ein Satz hinter einem Wort, das Minimap selbst schreibt, weiter als Statuszeile gelten („Status: active users are migrated“)? Ich habe es gelassen: Sonst verlöre ein Ticket wie „resolved siehe PR 12“ seinen Status und gälte als offen.

### agent-gruende

- Ist im Chat die Antwortdatei eines Projektprofils gerade nicht lesbar, merkt der Agent das nicht und könnte eine zweite Antwort danebenschreiben. Den ganzen Chat bei jeder unlesbaren Nachricht anzuhalten, würde Chats mit einer dauerhaft unlesbaren alten Datei stilllegen. Welches Verhalten soll gelten?
- Eine fertige Antwort in einem dauerhaft unlesbaren Chat versucht es weiter spätestens alle 30 s (Entscheidung L3, unverändert); ungelesene Nachrichten gehen nach etwa einer halben Stunde auf alle 5 Minuten zurück. Ist dieser Unterschied gewollt?
- Der Text zu `delivery-waiting` spricht von einem gesperrten Ordner, obwohl auch nur eine einzelne Datei gehalten sein kann. Soll er angepasst werden?
- Schon vorher vorhanden und unverändert: `prepareFolder`/`ensureChatDirectory` machen aus einem kurz gesperrten Ordner oder thread.md `exists` oder `outside`; `writeInboxAnswer` macht aus `unavailable` `failed`; PASSING des Schreibers enthält `denied` nicht; eine gehaltene referenzierte Datei ergibt endgültig `unsafe-reference`; nach einem Absturz mit gekürztem Text und unlesbarem eigenem Teil kommt `answer-unconfirmed`; unlesbare Nachrichten ohne Umgebungseintrag (ältere Version) stehen nicht als wartend da. Eigene Befunde daraus machen?
- Der volle Lint-Lauf war wegen eines Zeitablaufs in handyseite-ohne-fenster.test.ts rot, allein ist die Datei grün. Bitte auf einem ruhigen Rechner oder in der CI bestätigen.

### release-texte

- RT1, verwandte Stelle, nicht geändert: Der Bereich eines Session-Tokens mit Lauf (token-hold.ts, inside) kennt Worktrees weiter nur über rootsOf. Ohne Fenster lehnt das Tor dort einen Worktree neben dem Projekt ab, mit Fenster nicht. Ihn anzugleichen gäbe Session-Tokens mehr als bisher. Soll das geschehen?
- REL-143: Ein Worktree gehört immer zum Projekt, auch wenn er ein eigenes Client-Token hat oder selbst als Umgebung offen ist; ein Ticket mit --folder <Worktree> landet dann im Hauptordner des Tokens. environment-of.ts ordnet Sessions anders zu (ein offener Worktree gehört zu sich). Soll ein Worktree mit eigenem Token als eigenes Projekt gelten?
- REL-143: Die Kennzeichen .git, .scratch, .minimap und ENVIRONMENT.md sind meine Auslegung von „eigenes Projekt“. Folge: Auch ein Git-Submodul oder ein Paket mit eigenem .scratch im Projekt antwortet jetzt outside-scope. Ein Unterordner ohne Kennzeichen und ohne Token, der nur einmal im Fenster offen war, zählt weiter zum Projekt außen herum. Ist das so gewollt?
- Soll ein unbekannter Schalter beim Namen genannt werden? Vorhandene Tests verbieten fremde Namen in der Ausgabe.
- folderNamed: Eine ältere App übergeht das Feld, ein fremdes --folder wirkt dort weiter still. Soll AGENT_API_VERSION steigen oder die CLI warnen?
- no-access und access-revoked nennen keinen Ausweg. Soll es je Ursache einen Text geben?
- RT2: Hat ein Schreibversuch schon „Steuern“ angefragt, nennt der Lesebefehl trotzdem grant; grant antwortet dann request-higher und verweist aufs Fenster. Die CLI kann das nicht unterscheiden, weil die Tür die angefragte Stufe nicht mitschickt. Reicht das?

### rel-154b, Endstand

- Blocker und Ziel-Branch folgen ohne eigene Eingabe weiter still der Akte und fragen nur bei eigener Änderung. Auftragsgemäß unverändert; das Ticket nennt nur die drei Felder des Formulars. Soll dort dieselbe strenge Regel gelten?

### release-texte-3, Endstand

- Frage zu RT4: Der Arbeitsordner eines Laufs (run.workdir) zählt in belongsToCaller weiter ungeprüft. Wird sein Worktree während der Session gelöscht und durch ein anderes Projekt ersetzt, wirkte --folder darauf noch am Projekt der Session. Ob dort nur echte Worktrees gelten sollen, trägt der Auftrag nicht; nicht geändert.
- Zum Prüfen, Merge aebde85215: Konflikte in 9 Dateien. Weil agenten-zugriff/46 'Steuern' jetzt auch im Terminal von minimap serve erteilt, heißt es in der Hilfe nicht mehr 'nur im Fenster erteilt', sondern 'nur auf Anfrage erteilt, im Terminal von minimap serve oder im Fenster'. access-pending unter 'Steuern' nennt für ein Client-Token drei Wege: Terminal von serve, token grant, Fenster.
- Geänderte Erwartungen, alle aus dem Zusammenführen: face-parity.test.ts:277 (Text access-pending mit beiden Wegen); minimap-serve.test.ts, Hilfe zu serve (Optionen und Dreischritt) und 'Kern läuft schon; gehört er zur App, endet er mit ihr' im Test zu --folder; serve-core.folders.test.ts:110, Commit 21e21fa221 (--folder auf ein fremdes Projekt ist nach REL-143 outside-scope statt Erfolg; dass nichts geöffnet wird, prüft der Test weiter). Die übrigen Zeilen im Lieferzettel stammen aus release-texte und release-texte-2.
- origin/pr-369/stand-m3 steht inzwischen auf 91b2c11fb0 und ist nicht enthalten, weil der Auftrag nur den Merge am Anfang nennt. Eine Merge-Probe (git merge-tree) lief ohne Konflikt; getestet ist der Stand danach nicht.
- Abweichung: cli-face.ts lag nach Merge und RT5 über 400 Zeilen. cliLanguage steht darum unverändert in der neuen Datei cli-language.ts und wird von cli-face.ts weiter exportiert.

### akten-rumpf-zahlen, Endstand

- Ticket 36, Frage 1 (eigener Text unter 'Kommentare auf GitHub' beim Abgleich), nicht gebaut: Der Abgleich baut den Spiegel weiter neu auf, eigener Text darin geht wie bisher verloren. Spiegel und übriger Text sind in withoutMirror und syncedBody getrennt. Behalten, ablehnen oder melden wäre jeweils eine kleine Änderung an dieser Stelle.
- Ticket 36, Frage 2 (wem die erste Überschrift gehört), nicht gebaut: Sie entsteht weiter aus dem Titel. Gehört sie dem Menschen, sind readBody, renderWithBody und writeRecord anzupassen; gehört sie Minimap, bleibt es so.
- Ticket 36, Frage 3 (gehört ein Abschnitt wie '## Kommentare' aus der Beschreibung zur gezeigten Beschreibung), nicht gebaut: Die Anzeige endet weiter an der ersten solchen Überschrift (shownPart). Das Formular löscht den nicht gezeigten Teil nicht. Veröffentlichen und Übertragen aus Minimap senden weiter nur den gezeigten Teil. Bei Ja genügt es im Wesentlichen, shownPart alles zeigen zu lassen; bei Nein bleibt es so.
- Ticket 37 (was eine Zahl ohne Anführungszeichen in einem bekannten Textfeld bedeutet), nicht entschieden: Skript und Minimap lehnen ab, die Datei bleibt bytegleich. Soll sie als Text gelten, ändern sich numberField im Skript und das Schema in pull-request-record.ts. Bei anderen Textfeldern unter github, etwa labels oder head_sha, behält das Skript die Schreibweise, während Minimap die Akte ablehnt.
- Der Regeltest wege-in-den-auftrag zählt für src/main/pull-requests/files.ts 3 Fragen nach dem Datenordner, im Code stehen 4. Das ist schon auf 3c24be7360 und auf pr-369/befunde-akten-gesamt-3 rot. Auf stand-m3 allein stehen 3. Die Zahl hochzusetzen hieße, die Liste eines Regeltests zu ändern, darum habe ich es gelassen. Wer entscheidet, ob 4 richtig ist?
- Bitte gegenlesen, geänderte bestehende Erwartungen, alle durch den Befund: (1) pr-record-app.test.ts, 'abweichend-kennung.md': ['description'] zu [], weil das Skript die Kennungszeile ohne 'pr-' jetzt erkennt und der Rumpf sonst mit jedem --set wuchs (M2-37). (2) files.test.ts:139, 1.1/1000/31 zu 1.10/1e3/0x1F (M2-38). (3) yaml-comments.test.ts, 'bei zwei Platzhaltern', '"1": 2' zu '1: 2' (M2-38). (4) pr-record-einzeln.test.ts:81, 'passt nicht' zu 'Im Feld claim.pending_assignees steht eine Zahl', weil die Meldung das Feld nennen soll (M2-38); der alte Fall steht mit einem Abschnitt statt einer Zahl daneben. Die übrigen Zusicherungen, die 'liefern' nennt, stammen aus den Branches darunter.
- stand-m3 rückte während der Arbeit zweimal vor, und 'liefern' verlangte den Merge. Beide Merges hatten Konflikte in docs/architecture.md; ich habe beide Seiten behalten. Vor dem Zusammenführen bitte prüfen, ob stand-m3 oder gesamt-3 (dort 2 neuere Commits) weiter sind.
- Eigene, nicht gepushte Commits zu 36 und 37 habe ich vor den Merges lokal nachgebessert (amend und Zurücksetzen von Zwischenständen), fremde Commits nicht. Falls 'kein Umschreiben von Geschichte' auch das meinte: Es ist geschehen.
- Bekannte Grenzen bei M2-37: Alte Akten ohne Endezeile, deren Beschreibung sich geändert hat, behalten den alten Rest unter einer genau gleichen Überschrift. Mehrere Änderungen von Hand innerhalb der Beschreibung bleiben alle stehen, eher doppelt als verloren. Ein Titel mit Zeilenumbruch ist nicht behandelt.

Zu akten-rumpf-zahlen: Die Fragen zu 36 und 37 hat der Nutzer am 26. Dezember beantwortet (E306, E307). Die Zahl 4 im Regeltest ist richtig, siehe M2-96.

### rel-155

- `restoreState` fehlt in den Vorlagen von `get_docs`. Soll es hinein?

## Vorbereitete Aufträge

### dateien/99 (ENTWURF-2, P0)

Befunde: ENTWURF-2 = Ticket dateien/99 (P0). Andere nicht

Basis: origin/pr-369/stand-m3

Quelle: Ticket dateien/99, ganz lesen, seine sechs Abnahmekriterien sind der Maßstab: git show 8ec00f7f51f111302f73361edfc8873e47f7c131:.scratch/dateien/issues/99-zurueckgenommene-aenderung-kommt-wieder.md. Dazu Befund ENTWURF-2: git show origin/pr-369/reviews:.scratch/architecture/reviews/entwuerfe-aus-main.md. ENTWURF-1 = dateien/98 ist gesperrt, bis oberflaechen-architektur/23 gemergt ist

**Auftrag**

Es gilt .claude/skills/factory/writer-rules.md; wo dieser Auftrag etwas anderes sagt, gilt der Auftrag. Kein Ticket anlegen oder ändern. Klein und gründlich, kein Umbau.
Fehler: src/renderer/src/composables/use-edit-model.ts, dirty vergleicht während des Sicherns nur mit dem alten Grundstand. Tippen, es sichert von selbst, währenddessen den Text auf den alten Stand zurücknehmen und den Tab wechseln oder schließen: keine Frage, auf der Platte steht die zurückgenommene Änderung.
Regel: Ungespeichertes geht nie verloren. Solange gesichert wird, ist der Text ungespeichert, wenn er dem alten Grundstand ODER dem gerade geschriebenen Text nicht gleicht; der Vorschlag des Reviews (|| saving.value) ist gröber, prüfe beide und nenne die Wahl. NICHT TEIL DAVON: save meldet true, obwohl der Nutzer während des Schreibens weitergetippt hat. Das ist Ursache B in Ticket dateien/98 und kommt mit oberflaechen-architektur/23; ändere daran nichts. Teil davon ist aber der zurückgenommene Text auf jedem Weg aus Ticket 99: Tab wechseln und später schließen, Tab gleich schließen, Feld, Fenster, Workspace, je mit und ohne „Automatisch speichern“; ebenso die abgelaufene Frist, wenn die Datei vorn bleibt (danach ohne weitere Eingabe gesichert), der Stern in der Kopfzeile, solange der Text nicht der gerade geschriebene ist, und das scheiternde Sichern. Prüfe, ob || saving.value beim Schließen eine unnötige Rückfrage bringt, wenn der Text genau der gerade geschriebene ist; das soll nicht sein. Scheitert das Sichern, gilt wieder der Grundstand. Zustände, die weiter stimmen müssen: neue leere Datei (startNew, newFile), Stand von außen während des Sicherns (deferred), Überschreiben mit Rückfrage, Zusammenführen (merge), Entwurf nach dem Neustart (restore).
NICHT ANFASSEN, weil die Rahmen-Sitzung dort gerade arbeitet (origin/pr-357/oberflaechen-architektur-23): src/renderer/src/stores/editing.ts, leave-guards.ts, leave-answers.ts. In use-edit-model.ts ändert sie nur den Kommentar über save; lass diesen Kommentar stehen. Geht es nicht ohne eine dieser Dateien, bau den Teil, der geht, und nenne den Rest genau.
Erst rot: ein Test im Modell und einer über die echten Stores (Vorbild: vorhandene Tests zu editing und use-edit-model) mit genau dem gemeldeten Ablauf. Danach einmal in der gebauten App ansehen (E2E-Build unter xvfb-run, eigenes Profil, Beispielprojekt, das Schreiben künstlich verzögert; nie das Profil des Nutzers). Zum Schluss mit git merge-tree prüfen, dass der Branch mit origin/pr-357/oberflaechen-architektur-23 konfliktfrei ist, und dass die neuen Tests auch auf diesem zusammengeführten Stand grün sind. Vorhandene expect-Zeilen bleiben, jede geänderte nennen. Keine neue *.ssr.test.ts, keine Erlaubnisliste verlängern, höchstens 400 Zeilen je Datei unter src/, 450 unter tests/, Zyklen je Funktion unter 10. Der Rechner hat 16 GB und ist voll: Vitest mit --maxWorkers=2, vor vue-tsc und vor oxlint über alles mit free -m prüfen, dass 10 GB frei sind; 137 oder SIGKILL heißt Speicher, kein Befund. Zum Schluss npm run factory -- liefern <branch> --basis origin/pr-369/stand-m3 im Hintergrund auf dem Endstand, dazu npx vitest run --project lint --maxWorkers=2; die Ausgabe unverändert in den Bericht. Hilfsdateien in einen eigenen, eindeutig benannten Unterordner im Scratchpad.
Geh am Ende jedes Abnahmekriterium einzeln durch und nenne den Beleg. Geht eines nicht, ohne eine gesperrte Datei anzufassen, nenne genau welches und warum.

**Prüfung**

Eigene Zufallsfolgen über echten Stores und einer nachgebauten Platte mit verzögertem, scheiterndem und abgelehntem Schreiben, mindestens 5.000: tippen, zurücknehmen auf den alten, den geschriebenen und einen dritten Text, Autosave an und aus, von Hand sichern, zwei Sicherungen hintereinander, Stand von außen, Tab wechseln und schließen, neue leere Datei, Zusammenführen, Neustart mit Entwurf. Regel: Nach jeder Folge steht der letzte Text des Nutzers auf der Platte, im Editor, oder er wurde gefragt; ohne Unterschied fragt niemand. Dazu der gemeldete Ablauf in der gebauten App mit verzögertem Schreiben. Weitergetippter neuer Text, der verloren geht (dateien/98), ist nicht Teil davon: getrennt zählen und nur nennen, wenn er gegenüber der Basis häufiger wird. Jedes Abnahmekriterium aus Ticket 99 einzeln nachstellen. Kein Test abgeschwächt. Vitest mit --maxWorkers=1.

### native-pull-requests/36 und 37, Rest (P1)

Befunde: M2-37 (P1) und M2-38 (P1), der bisher offene Teil. Andere nicht

Basis: `pr-369/befunde-akten-rumpf-zahlen` (`cfd00caaa3`)

Quelle: Tickets native-pull-requests/36 und /37 in der Fassung auf origin/pr-369/entscheidungen-307 (ce52b5ae35d7aeaf75558f4f7fbc917bb14160f6; vorher git fetch), ganz lesen: ihre Abnahmekriterien sind der Maßstab. Dazu E306 (36) und E307 (37) in .scratch/architecture/specs/zielarchitektur.md auf demselben Branch. Voriger Auftrag und Regeln: /tmp/claude-0/s/472234148369/scratchpad/as3.json

**Auftrag**

Zuerst git merge --no-edit origin/pr-369/stand-m3. Es gilt .claude/skills/factory/writer-rules.md und alles aus dem hint in as3.json außer dem Absatz OFFEN: Der Nutzer hat am 26.12. entschieden (vom Art-Director übermittelt).
36: Eigener Text unter „Kommentare auf GitHub“ und eine eigene erste Überschrift bleiben immer stehen; erneuert wird nur, was von GitHub kommt. Eine Überschrift wie „Kommentare“ aus der Beschreibung gehört zur Beschreibung und wird mit ihr gezeigt.
37: Eine Zahl ohne Anführungszeichen in einem bekannten Textfeld gilt als Text in genau ihrer Schreibweise (branch: 0042 heißt 0042); Skript und Minimap finden die Akte darunter, legen keine zweite an und schreiben sie so, dass sie Text bleibt.
Vorhandene Akten der Fassungen 1 bis 3 bleiben lesbar. Lässt sich nicht sicher sagen, was von GitHub kommt und was eigen ist, bleibt der Text stehen. Je Befund eigene Commits, zuerst rot. Vorhandene expect-Zeilen bleiben, jede geänderte mit Grund nennen (auch solche, die der Vorgänger nur bis zur Antwort so festlegte). Geh am Ende jedes Abnahmekriterium beider Tickets einzeln durch und nenne den Beleg.
Offen in 37 sind nur Zahlen wie title: 1.10: Behalte die Schreibweise, das ist nach beiden erlaubten Ausgängen richtig.

**Prüfung**

Alles aus dem check in as3.json, jetzt ohne Ausnahme für offene Fragen: eigener Text an jeder Stelle des Abschnitts „Kommentare auf GitHub“ (davor, zwischen, hinter Kommentaren), mit neuen, geänderten und gelöschten Kommentaren; eigene und fehlende erste Überschrift; Beschreibungen mit jeder Überschrift aus Ticket 36; bekannte Textfelder mit jeder Zahlenschreibweise aus Ticket 37 in Skript und Minimap, samt Finden, Koppeln, Anlegen und Abgleich. Jedes Abnahmekriterium beider Tickets einzeln. Kein Test abgeschwächt. Vitest mit --maxWorkers=1.

### Agenten-Gründe 5 (P2)

Befunde: AG6 (Rückschritt, zuerst), AG7 (Rückschritt), AG8. Alle P2, andere nicht

Basis: b8f923c7fe899af20f1712cdec8b041c0ef0290d

Quelle: Prüfbericht zu agent-gruende-4 mit Belegen: /tmp/claude-0/-home-user-Minimap/1297ed14-1a19-5721-9406-52e88a5eade5/tasks/wqdw5s1mh.output (verdicts zu AG1 und M2-24, newProblems: AG6 verworfener Blick, AG7 falscher Grund nach beantworteter Nachricht); der vorige Auftrag samt Maßstäben: /tmp/claude-0/s/472234148369/scratchpad/ag4.json

**Auftrag**

Zuerst git merge --no-edit origin/pr-369/stand-m3. Es gilt .claude/skills/factory/writer-rules.md; wo dieser Auftrag etwas anderes sagt, gilt der Auftrag. Kein Ticket ändern. Je Befund ein eigener Commit, zuerst rot.
Dies ist die fünfte Runde an derselben Stelle. Miss deshalb nicht nur die gemeldete Folge, sondern schreib dir vor dem Bauen die Zustände auf (Ordner verfolgt, nicht verfolgt, im Aufbau; Profil gesehen, abgeglichen, weg; Fenster je Ordner; Nachricht offen, beantwortet durch Agent, beantwortet durch Profil; Chat lesbar, gehalten) und prüfe jeden Übergang; nenne die Tabelle im Bericht. Lieber eine einfache Regel als ein weiterer Sonderfall.
AG6: profileSeen in src/main/agent-inbox/delivery-service.ts verwirft einen Blick, solange die Zustellung einen bekannten Ordner nicht verfolgt (Fenster zu und wieder auf). Verschwindet das Profil vor dem ersten Scan, bleibt die Nachricht liegen. Regel: Wer wegen eines Projektprofils ruht, erfährt immer, dass es weg ist. Ein Blick geht nie verloren; zugleich darf nach dem letzten Fenster kein Zeitgeber weiterlaufen (Regel des vorigen Bündels).
AG7: unreadableOf in src/main/ipc/plugins/inbox/agent-chats.ts nennt eine Nachricht wartend, die ein Projektprofil schon beantwortet hat, sobald ihr Chat gehalten ist. Regel: Ein genannter Grund stimmt; was beantwortet ist, wartet nicht. Lässt sich das bei gehaltenem Chat nicht lesen, muss es vorher bekannt sein oder es steht nichts da.
AG8 (älter, vom Prüfer deterministisch nachgestellt): Öffnet das Fenster eines Worktrees, während ein Profil da ist, trägt instancesFor in src/main/agents/runtime.ts es nicht in instance.environments ein; schließt danach der Hauptordner, endet das erneute Fragen, und eine fertige Antwort bleibt 48 h ohne Grund liegen. Regel: Solange ein Fenster des Repositorys offen ist, geht eine fertige Antwort hinaus, sobald sie kann.
AG4, AG5, M2-24, M2-26 und die übrigen Punkte aus agent-gruende-2 bis 4 bleiben zu, keine Nachricht bekommt 0 oder 2 Antworten. Offene Fragen aus dem Bericht nicht entscheiden. Vorhandene expect-Zeilen bleiben, jede geänderte nennen. Keine neue *.ssr.test.ts, keine Erlaubnisliste verlängern, höchstens 400 Zeilen je Datei unter src/, 450 unter tests/, Zyklen je Funktion unter 10, auch in Tests. Der Rechner hat 16 GB und ist voll: Vitest mit --maxWorkers=2, vor vue-tsc und vor oxlint über alles mit free -m prüfen, dass 10 GB frei sind; oxlint sonst nur auf deinen Dateien. 137 oder SIGKILL heißt Speicher, kein Befund. Zum Schluss npm run factory -- liefern <branch> --basis origin/pr-369/stand-m3 im Hintergrund auf dem Endstand; die Ausgabe unverändert in den Bericht. Hilfsdateien in einen eigenen, eindeutig benannten Unterordner im Scratchpad.

**Prüfung**

Zufallsfolgen über echtem Scan, Koordinator, Schreiber, Zustellung, profile-watch, inboxAgentChats und Laufzeit, mindestens 5.000: zwei Ordner desselben Repositorys, Fenster auf und zu in jeder Reihenfolge, mit künstlicher Verzögerung beim Abo und beim Stamm, Profil an und weg auch zwischen zwei Blicken, Antwort durch Agent oder durch Profil, Pause, gehaltener Ordner, thread.md, Quellnachricht, Antwortdatei, Uhr bis 48 h. Regeln: genau eine Antwort je Nachricht, solange ein Fenster offen und nichts gehalten ist; jede ruhende Nachricht nennt ihren wahren Grund; Beantwortetes nennt keinen; ohne Fenster läuft kein Zeitgeber. Die drei gemeldeten Folgen wörtlich. AG4, AG5, M2-24, M2-26 mit je einer Stichprobe, agent-lock.real-git 10-mal. Kein Test abgeschwächt. Vitest mit --maxWorkers=1.

### Voriger Auftrag zu 36 und 37 (gilt für den Rest weiter)

**Auftrag**

VORAB, Prüfbericht mit Belegen: newProblems in /tmp/claude-0/-home-user-Minimap/1297ed14-1a19-5721-9406-52e88a5eade5/tasks/wux6s97wy.output. AG9: lock in src/main/pull-requests/files.ts überschreibt den Schaden der gezeigten Kopie mit dem der maßgeblichen; damagedFor in second-record.ts nennt danach beim Anlegen eine Datei mit dem Fehler einer anderen. Regel: Jede Ablehnung nennt Datei, Ordner und genau den Schaden dieser Datei. AG10: Der Kommentar an lockedBranches in src/shared/pull-requests.ts stimmt nur für ganz unlesbare Akten; richtigstellen (danach npm run kit:build, falls nötig). Prefix dafür native-pull-requests/33.
Zuerst git merge --no-edit origin/pr-369/stand-m3. Es gilt .claude/skills/factory/writer-rules.md; wo dieser Auftrag etwas anderes sagt, gilt der Auftrag. Tickets nicht anlegen, nicht ändern, keine Haken. Je Befund eigene Commits, zuerst rot.
OFFEN, NICHT BAUEN: Beide Tickets enthalten Fragen, die der Nutzer noch nicht beantwortet hat. Ticket 36: (1) eigener Text unter „Kommentare auf GitHub“ beim Abgleich, (2) wem die erste Überschrift gehört, (3) ob ein Abschnitt wie ## Kommentare aus der Beschreibung zur gezeigten Beschreibung gehört. Ticket 37: was eine Zahl ohne Anführungszeichen in einem bekannten Textfeld bedeutet. An diesen Stellen bleibt das heutige Verhalten, soweit es ein anderes Kriterium nicht verbietet; nenne im Bericht je Frage, was gebaut ist, was offen bleibt und wie klein der Rest für jede mögliche Antwort ist. Wähle Lösungen, die jede Antwort zulassen.
FREI in 36: --set mit jedem Schalter und --migrate (auch mit Umbenennen, Fassung 1 bis 3) lassen den Abschnitt „Kommentare auf GitHub“ samt eigenem Text unverändert, ein späterer Abgleich legt keinen zweiten Spiegel an; dieselbe Beschreibung noch einmal zu übernehmen ändert am Rumpf nichts (--sync, PR ohne Schalter, in Minimap Übernehmen und Formular), gleich welche Überschriften sie enthält und welche Abschnitte folgen; geändert steht nur die neue da; eigene Zeilen unter ## Kommentare, ## Übergaben und ## Mitarbeit bleiben einmal erhalten. Skript und Minimap gleich.
FREI in 37: Jede Zahl, die ein Schritt nicht setzt, steht in unbekannten Feldern auf jeder Ebene Zeichen für Zeichen da wie vorher; Feldnamen, die wie Zahlen aussehen, ebenso oder Ablehnung mit Datei bytegleich; kein Schritt macht aus einer Zahl in einem bekannten Textfeld einen anderen Wert und keiner stürzt ab. Für bekannte Textfelder nimm bis zur Antwort den sicheren Weg, der nichts vorwegnimmt: Datei bytegleich lassen und mit Datei und Feld ablehnen, wie Minimap es schon tut; keine zweite Akte für diesen Branch. Der Weg über das YAML-Dokument (Quelle statt Werte), den der Kommentarerhalt aus Ticket 32 schon nutzt (yaml-comments, yaml-write), ist vermutlich der richtige Ort; kein zweiter Weg daneben.
Der Test „spiegelt GitHub-Kommentare neu und lässt den Spiegel beim Lesen weg“ in tests/unit/scripts/pr-record.test.ts bleibt gültig. Tickets 27, 29, 31, 32, 33, 34, dazu AG-1 bis AG-5 und M2-86 bleiben zu. Kit und erzeugte Skripte nur über npm run kit:build. Vorhandene expect-Zeilen bleiben, jede geänderte mit Grund nennen. Keine Erlaubnisliste verlängern, höchstens 400 Zeilen je Datei unter src/, 450 unter tests/, Zyklen je Funktion unter 10 (auch in Tests). NIE echte Akten unter .minimap/pull-requests/ verändern, nie GitHub aufrufen. Der Rechner hat 16 GB und ist voll: Vitest mit --maxWorkers=2, vor vue-tsc und vor oxlint über alles mit free -m prüfen, dass 10 GB frei sind; oxlint sonst nur auf deinen Dateien. 137 oder SIGKILL heißt Speicher, kein Befund. Zum Schluss npm run factory -- liefern <branch> --basis origin/pr-369/stand-m3 im Hintergrund auf dem Endstand, dazu npx vitest run --project lint --maxWorkers=2; die Ausgabe unverändert in den Bericht. Hilfsdateien in einen eigenen, eindeutig benannten Unterordner im Scratchpad.

**Prüfung**

Eigene Zufallsproben gegen das echte Skript als Prozess und gegen createPullRequests mit echter Datei, je mindestens 2.000 Akten: Köpfe mit allen Zahlenschreibweisen der Tabelle in Ticket 37 an jeder Stelle und als Feldname, Rümpfe mit allen Überschriften aus Ticket 36 in jeder Reihenfolge samt eigenem Text, LF und CRLF; je Akte eine Folge aus --set mit jedem Schalter, --sync gleich und geändert, PR ohne Schalter, --triage, --migrate mit und ohne Umbenennen und in Minimap Stufe, Formular, Übernehmen. Unabhängiger Vergleich ohne den Code des Schreibers: Keine Zeile verschwindet oder verdoppelt sich, keine Zahl ändert ihre Schreibweise, jede Ablehnung lässt die Datei bytegleich und nennt sie; Abweichungen nur an den offenen Fragen, und die richtig benannt. Die 66 echten Akten als Kopie im Temp-Ordner: nach jedem Schritt nur die gesetzten Felder anders. AG-1 bis AG-5, M2-86, Tickets 27, 31, 32 mit je einer Stichprobe. Kein Test abgeschwächt. Vitest mit --maxWorkers=1.
