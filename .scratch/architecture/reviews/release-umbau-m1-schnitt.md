# Freigabeprüfung am Schnitt: M1 des Umbaus

Geprüfter Commit: `263e379c2710a5b6a906a3d6a2d6bff553e7f752` (25. Dezember 2026). Sein Produktcode ist gleich dem des Schnitts `d8695a76f9fe8188ac6ff147e421ca45c2f9df2f`; dort liegen nur drei Tests wieder am alten Ort. Acht neue, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. Frühere Urteile auf `683a70344`: `release-<paket>.md`.

## Prüfer produkt-1

Alle drei Pakete sind aus Produktsicht frei auf 263e379c2710a5b6a906a3d6a2d6bff553e7f752. Jeden früher aufhaltenden Befund habe ich selbst am Commit geprüft, er ist weg: AGENT-1, 2, 3, 4, 6, REL-3 und REL-4 (agent), REL-26 (tueren) und TERMINAL-1 (terminal). Der Beleg mit `::1` stammt aus zwei CI-Läufen im Fork, in denen kein Fall übersprungen wurde. Es bleiben vier P2, keiner hält auf: Zwei betreffen die Dokumentation (Ticket 71 nennt bekannte Grenzen nicht; die Zählung der Sonderrechte fehlt nach #336), zwei das Verhalten des Agenten (Randfälle bei Commit und Notstopp; viele Gedanken zugleich).  Grundlage: 834 Fälle in einzelnen Testdateien grün, einige doppelt gefahren, 3 wegen fehlendem IPv6 übersprungen. Dazu kommen eine eigene Probe mit echtem Git und der gelesene Code. In der laufenden App habe ich nichts selbst geprüft.

### Mitgelieferter Agent: frei

AGENT-1, 2, 3, 4, 6, REL-3, REL-4 und REL-1, 5, 6, 7, 8 sind am Commit weg: am Code gelesen, die Tests dazu selbst gefahren und grün. Auch die neueren P1 (AGENT-24, 25, 35, 36) sind behoben. Offen sind nur P2: Grenzen des Agenten, die Ticket 71 nicht nennt, und seltene Randfälle. E247 bis E255 sind eingehalten, soweit sie das Paket betreffen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem aus dem Plan | ja | Test mit Attrappe und am Code gelesen: eigene Kennung `assistant`, Tor als `minimap-agent` ohne Session (`operationsAt` in src/main/app/minimap-agents-parts.ts). REL-3 weg: src/main/agents/thought.ts gibt den Server ohne Variablen in den Turn. E2E Linux: Der Fall „antwortet mit angemeldetem Claude und den Werkzeugen der App“ steht in agent-antwortet.e2e.mjs (gelesen); die E2E-Jobs der Läufe 51788858817 und 51816822153 im Fork sind grün. |
| 2. Für sich nutzbar ohne spätere Meilensteine | ja | Test mit Attrappe, selbst gefahren: journal.test.ts grün. 30 bis 60 Chats laufen weiter, auch nach einem Neustart; ein Journal über der alten Grenze wird wieder nutzbar (AGENT-1 weg). Ohne Anmeldung antwortet die Vorlage und nennt den Weg zu Claude Code (E253). |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Am Code gelesen: Turn mit `capabilityProfile: 'read-only'`, Server und Token nur für den einzelnen Lauf, das Token endet mit dem Gedanken. Der Diff schreibt keine Konfiguration eines Anbieters. |
| 4. Vorsichtig mit laufender Arbeit | ja | Test mit Attrappe, selbst gefahren: runtime-pause (16 Fälle) und agent-pause grün. Der Notstopp bricht sofort in allen Ordnern ab, auch wenn ein Ordner beim Speichern hängt (AGENT-3, 24 weg). Eine Session hat über `ownership.reserve` nur einen Schreiber. runtime-worktree belegt E250 (AGENT-6 weg). |
| 5. Ruhig, keine unerwarteten Starts oder Kosten | ja | Test mit Attrappe, selbst gefahren: Eine Notiz an eine Gruppe startet den anderen Empfänger nicht (AGENT-4 weg). Eine ältere, schon abgeglichene Notiz wird nicht nachgeholt. Mit Projektprofil `assistant` ruht der mitgelieferte Agent (AGENT-2 weg). Dass eine Nachricht Kontingent kostet, ist entschieden (E247); der Composer sagt „aktiviert 1 Agenten“. Rest: AGENT-13 (viele Gedanken zugleich), P2. |
| 6. Status auch als Wort | ja | Komponententest, selbst gefahren (InboxAgentWork, InboxShippedAgent je 14 grün): unter der Nachricht „in Arbeit“ mit „Stoppen“, „wartet“, „gescheitert“ oder „angehalten“ mit Grund (REL-4, AGENT-25, 35 weg). In der laufenden App nicht selbst gesehen. |
| 7. Brechende Änderungen richtig und vollständig | ja | Am Code gelesen: docs/breaking-changes.md:44 nennt Ordner, `.gitignore`, Schlüssel, `inbox-environment`, die Adresse und das Verhalten bei eigenem Profil. Das stimmt jetzt mit runtime.ts, journal.ts und message-environments.ts überein. |
| 8. Grenzen, offene Kriterien und Haken ehrlich | ja | Am Code gelesen: In 71 und 22 ist kein Haken gesetzt, die Live-Prüfung steht als offen, 75 bis 78 sind als Folge genannt. docs/architecture.md:461 beschreibt Pause und Notstopp richtig. Nichts verspricht mehr, als gebaut ist. Lücke als P2: Ticket 71 hat einen veralteten Satz und nennt die bekannten P2-Grenzen nicht. |
| 9. Daten vorwärts und rückwärts verträglich | ja | Test mit Attrappe und am Code gelesen: Journale älterer Stände lesen sich gekürzt weiter. Die Umgebung je Nachricht liegt in einem eigenen Journal, damit eine ältere Fassung den Abgleich weiter liest. Antworten sind gewöhnliche Nachrichten. |

### Sichere Türen: frei

Der einzige aufhaltende Befund (REL-26, kein Lauf mit `::1`) ist erledigt: Zwei CI-Läufe unter Linux fahren alle 7 Fälle ohne Überspringen, loopback.ts ist seitdem unverändert. REL-27 bis 33, KOPPLUNG-N1 bis N3 und TUEREN-1, 2 sind behoben, die Nacharbeit steht im Ticket. Windows und macOS sind im Ticket als offen genannt.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem aus dem Plan | ja | Plattformtest in der CI unter Linux, Protokolle gelesen: loopback.platform.test.ts mit 7 Tests in den Läufen 51788858817 (f093c737e) und 51816822153 (d26c234ad), ohne „kennt ::1 nicht“. Test mit Attrappe, selbst gefahren: Kopplung und `ollama.prompt` grün. |
| 2. Für sich nutzbar ohne spätere Meilensteine | ja | Am Code gelesen: Alle drei Tickets härten ausgelieferte Funktionen und brauchen weder Journal noch Register. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Am Code gelesen: Minimaps eigene Einträge nennen weiter 127.0.0.1, kein Hook und keine fremde Konfiguration geändert. |
| 4. Vorsichtig mit laufender Arbeit | ja | Am Code gelesen und Test mit Attrappe: Ein Entzug gilt zuerst im Speicher (identity.ts, `withdraw`) und bleibt über Aus und Ein bestehen. Die Grenze von 8 Verbindungen schließt nur neue. |
| 5. Ruhig, keine unerwarteten Starts oder Kosten | ja | Am Code gelesen: Der Start bleibt auf Klick oder „Mit der App starten“, kein Modellaufruf. Eine Flut von Anfragen landet in `pairing.log` und verdrängt `main.log` nicht (KOPPLUNG-N2, N3 weg). |
| 6. Status auch als Wort | ja | Komponententest, selbst gefahren (RemoteControl.test.ts, 13 grün): Der ungespeicherte Entzug kommt aus dem Hauptprozess und steht in jedem Fenster als Satz mit „Erneut versuchen“ (TUEREN-1 weg). Nicht erteiltes Recht hat einen eigenen Grund (REL-27 weg). |
| 7. Brechende Änderungen richtig und vollständig | ja | Am Code gelesen: docs/breaking-changes.md nennt `::1`, den zusätzlichen Host, die neue Startbedingung mit `port-in-use` und den Weg samt `.codex/config.toml`; das passt zu `listenOnLoopback`. |
| 8. Grenzen, offene Kriterien und Haken ehrlich | ja | Am Code gelesen: In 18, 58 und 23 ist kein Haken gesetzt. 58 nennt die Lücke nach einem Neustart und was in der App nicht geprüft ist. 18 sagt noch, Linux mit IPv6 zeige erst die CI; das ist zu vorsichtig, nicht falsch zugunsten des Pakets. |
| 9. Daten vorwärts und rückwärts verträglich | ja | Am Code gelesen: Das Schema der Kopplungsdatei liest alte Dateien weiter, `ollama.prompt` bleibt `nullable(string)`. Gekürzt wird nur ein Ablauf über 90 Tagen. |

### Auftrag ins Terminal, Kern abgesichert: frei

TERMINAL-1 ist weg: `pastePrompt` verlangt ein Muster des Anbieters und eine leere Eingabe, sonst gibt es einen Grund statt eines Einfügens. REL-36, 39 bis 43 und die KERN-Befunde sind behoben, die Regeltests und Unit-Tests dazu grün. Offen bleibt sessions/94, Kriterium 2 (E255). Neu ist nur ein P2 zur Zählung der Sonderrechte nach dem Holen von main.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem aus dem Plan | ja | Test mit Attrappe, selbst gefahren: TerminalPane.input, use-review-handoff, workflow-existing-session, handoff-queue und prompt-patterns grün. Am Code gelesen: use-session-terminal.ts, `pastePrompt`. Kern: Lauf `kern` in der CI bereit nach 1026 ms, 6069 ms im Ganzen (Lauf 51816822153). |
| 2. Für sich nutzbar ohne spätere Meilensteine | ja | Test mit Attrappe: Claude Code bekommt Aufträge wie bisher, andere Anbieter einen geschlossenen Grund. Für Prüfnotizen bleibt „Auftrag kopieren“. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Am Code gelesen: keine Hooks, keine fremde Konfiguration; das Aufnahmeskript tippt selbst nichts. |
| 4. Vorsichtig mit laufender Arbeit | ja | Test mit Attrappe, selbst gefahren: Bei Entwurf oder Rückfrage fügt keiner der vier Wege etwas ein. Der Rest (nach `/resume` eine andere Session im selben Terminal) ist älter, ohne Enter und als sessions/96 erfasst. |
| 5. Ruhig, keine unerwarteten Starts oder Kosten | ja | Am Code gelesen: Ohne Muster fragt der Workflow nicht nach und weckt die Session nicht (workflow-session-delivery.ts, `unsupported-session`). Prüfnotizen gehen ohne Enter hinein. |
| 6. Status auch als Wort | ja | Am Code gelesen und Test mit Attrappe: Lauf, Studio und Handy nennen je einen eigenen Grund (REL-36, 39, 40, 41 weg); im Dokument steht, dass die Eingabe nicht leer ist. |
| 7. Brechende Änderungen richtig und vollständig | ja | Am Code gelesen: docs/breaking-changes.md nennt den Wegfall anderer Anbieter bei Prüfnotizen mit Ausweg und den neuen Wert `unsupported-session` im Laufjournal, samt der Folge für ältere Fassungen. |
| 8. Grenzen, offene Kriterien und Haken ehrlich | ja | Am Code gelesen: In 94, 63 und 37 ist kein Haken gesetzt. Kriterium 2 von 94 steht offen mit Grund und Rezept, die Dauer des Laufs steht in 37 und stimmt mit dem Protokoll der CI. In 63 fehlt der Stand nach #336, das Kriterium dazu ist nicht abgehakt (P2). |
| 9. Daten vorwärts und rückwärts verträglich | ja | Am Code gelesen: Alte Läufe und Studio-Aufträge lesen sich unverändert. Rückwärts liest eine ältere Fassung das Laufjournal nicht mehr, sobald der neue Grund darin steht; das ist wie bei `account-off` und dokumentiert. |

#### REL-2 · P2 · agent · hält nicht auf · auf main: nein: Ticket 71 hat einen veralteten Satz und nennt die bekannten Grenzen des Agenten nicht

- **Stelle:** .scratch/agents-actors-and-personas/issues/71-mitgelieferter-agent.md, „## Comments“; .scratch/architecture/reviews/agent-im-composer.md im Stand (endet bei AGENT-15)
- **Grund:** Das Ticket sagt noch, der Agent antworte bis agenten-zugriff/22 ohne Ansicht; 22 ist gebaut. Die offenen P2 ab AGENT-20 (etwa 26 bis 31 und 38 bis 41) stehen nur im Branch der Reviews, nicht im übertragenen Stand und in keinem Ticket. Es hält nicht auf: Kein Haken ist gesetzt und nichts verspricht zu viel.
- **Vorschlag:** Einen Kommentar in 71 ergänzen (22 gebaut, E247, E250, E253, bekannte Grenzen) und die offenen P2 in ein Folgeticket legen oder die Review-Dateien im Stand nachführen.

#### AGENT-31, AGENT-38 · P2 · agent · hält nicht auf · auf main: nicht geprüft: Randfälle: Eine fertige Antwort geht bei einem Commit genau im Schreibmoment verloren, und nach einem Notstopp kann ein wartender Ordner noch starten

- **Stelle:** src/main/ipc/plugins/inbox/agent-chats.ts (`reply`); src/main/agent-inbox/delivery-service.ts (`emergency`, `stopped`)
- **Grund:** Am Code gelesen und in den Reviews nachgestellt. Eigene Probe mit echtem Git: Liegt die Sperre schon vor dem Schreiben, wartet der Agent und stellt die Antwort danach zu. Es bleibt nur das Fenster von 0,1 bis 0,4 s mitten im Schreiben. Der Chat sagt dann „gescheitert · Nicht bestätigt“, der Nutzer kann neu fragen. AGENT-38 braucht zugleich eine Sperre und einen Notstopp aus einem anderen Ordner.
- **Vorschlag:** Vorübergehende Gründe beim Schreiben der Antwort erneut versuchen; beim Notstopp auch die wartenden Einträge merken. Beides in ein Folgeticket.

#### AGENT-13 · P2 · agent · hält nicht auf · auf main: nein: Beliebig viele Gedanken des Agenten laufen zugleich

- **Stelle:** src/main/agents/runtime.ts (`run`, `wake`)
- **Grund:** Am Code weiter ohne Obergrenze. Nach dem Fortsetzen einer Pause starten alle wartenden Chats gleichzeitig. Es hält nicht auf: Jede Nachricht schrieb der Nutzer selbst, je Chat läuft höchstens ein Gedanke, und Notstopp und „Stoppen“ wirken.
- **Vorschlag:** Eine kleine Obergrenze je Agent setzen, der Rest wartet mit dem Wort „wartet“.

#### REL-87 · P2 · terminal · hält nicht auf · auf main: nein: Die Einordnung der Sonderrechte kennt die Einträge aus #336 noch nicht

- **Stelle:** .scratch/architecture/research/einordnung/e-host-dienste.md; .scratch/erweiterungen/issues/63-erlaubnisliste-berichtigen-zwei-tote-eintraege-von-git-falle.md, Kriterium 5; tests/lint/core-glieder-erlaubt.ts
- **Grund:** Selbst gezählt: Die Liste hat 144 Einträge, davon 9 für `azure-devops`; die Tabelle nennt Azure nirgends. Kriterium 5 verlangt je Eintrag ein Ziel und gleiche Zahlen. Es hält nicht auf: Das Kriterium ist nicht abgehakt, es bindet erst den Beginn weiterer Tickets aus Schritt 10, der Nutzer merkt nichts, und die geprüfte Nachführung liegt auf `pr-369/einordnung-336`.
- **Vorschlag:** `pr-369/einordnung-336` mergen, bevor ein weiteres Ticket aus Schritt 10 beginnt; bis dahin 63 nicht abhaken und den offenen Stand im Ticket nennen.

**Nicht geprüft:**

- Die laufende App selbst: Agent im Chat, Dialog Remote Control und Einfügen von Prüfnotizen habe ich nicht gestartet; belegt sind sie über Tests, Code und CI
- Ein echter Gedanke mit angemeldetem Claude-Konto: Kosten, Dauer, Werkzeug für die Ansicht
- `::1` auf dieser Maschine (kein IPv6, 3 Fälle übersprungen); der Beleg kommt aus der CI unter Linux
- Windows und macOS für alle drei Pakete, auch der zweite Bind auf `::1` (mcp-server/18, Kriterium 4)
- Ein CI-Lauf genau auf 263e379c2: Gelesen habe ich nur die Läufe auf f093c737e und d26c234ad
- Echte CLIs von Codex und Gemini (sessions/94, Kriterium 2, nach E255 offen)
- Ein echtes Handy an Remote Control und ein echter Schreibfehler auf der Platte
- AGENT-31 und AGENT-38 mitten im engen Zeitfenster: nur am Code und in den Reviews gelesen, nicht selbst ausgelöst
- Volle Testsuite, `quality:change` und ganzes ESLint
- Verhalten einer älteren ausgelieferten Fassung mit den neuen Daten: nur am Schema gelesen

## Prüfer produkt-2

Geprüft auf 263e379c2. ECS und Factory sind frei, das Projekt-Kit ist nicht frei.  - **Kit:** Alle früher aufhaltenden Fehler sind weg, von mir nachgestellt. Es hält nur eine Lücke in den Dokumenten: Vier bekannte Fehler der Kopf-Leser und -Schreiber (einer mit Datenverlust) sind auf main gleich, haben in diesem Commit aber kein Ticket. Der Baubericht sagt dort „kein P0 oder P1 offen“. Nach E279 brauchen sie Ticket und offene Nennung. Die Tickets liegen fertig auf pr-369/fehler-aus-main; dazu genügt ein Satz im Baubericht. - **ECS:** ECS-1 bis 6 und REL-48 bis 52 sind behoben. ECS-7 ist als Grenze benannt und hat ein Folgeticket. - **Factory:** Startet Sitzungen erst nach Absprache, lockert keine Regel ohne Ja, enthält in den Dateien nichts Privates. - **Vor dem Push:** Alte Commits enthalten fünf Sitzungslinks und zwei Geldbeträge (505 USD in lauf.json, rund 290 USD in SKILL.md). Die Übertragsanleitung nennt den ersten Betrag nicht. Im öffentlichen Projekt lässt sich das nicht zurückholen; der Nutzer muss beide sehen und zustimmen.

### Projekt ohne Minimap abfragen: nicht frei

Das Kit selbst hält: KIT-1 bis 4, SPUR-1 und Kit-Leser 1 bis 3 habe ich am Commit nachgestellt, alle sind weg, ebenso KIT-5, 6, 7 und REL-17 bis 23. Offen ist nur Punkt 8. Vier bekannte Fehler derselben Leser und Schreiber (KIT-27 mit Datenverlust, KIT-15, KIT-23, KIT-24) stecken auch in main. Nach E279 halten sie nur dann nicht auf, wenn sie ein Ticket haben und offen genannt sind. Beides fehlt in diesem Commit, und der Baubericht sagt zu den Lesern „kein P0 oder P1 offen“. Die Tickets liegen geprüft auf pr-369/fehler-aus-main. Kein Code muss sich ändern.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem aus dem Plan | ja | Ausgeführt unter Linux: alle 13 Befehle an fixtures/project-kit und sechs davon an einer Kopie dieses Repositorys (80 Bereiche, 64 offene Pull Requests, stand 4,1 s, Exit 0). Konfliktmarker in einer Akte: prs, blocker, stand und pr nennen die Datei, Exit 1. YAML-Bombe, 600 KB kaputtes XML, A1-A9999999999 und 100.000-mal „](a“: je unter 0,4 s, kein Absturz. |
| 2. Für sich nutzbar ohne spätere Meilensteine | ja | Ausgeführt unter Linux: Vorlage als .minimap/kit.mjs kopiert läuft ohne node_modules unter Node 22 und 24. docs/projekt-kit.md beschreibt den Weg von Hand, README verweist darauf. Der Klick in der App kommt mit geteilte-domaene/11 und ist als fehlend benannt. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Am Code gelesen: Das Bündel nimmt aus node:fs nur lesende Funktionen; kein child_process, kein writeFile, kein node:http, kein fetch. ADR 0055 schließt Einträge in fremder Konfiguration aus. |
| 4. Vorsichtig mit laufender Arbeit | ja | Ausgeführt unter Linux: Prüfsummen aller Dateien nach 17 Aufrufen gleich. Test mit echten Dateien: project-kit.test.ts und project-kit-abfragen.test.ts grün. |
| 5. Ruhig, keine unerwarteten Starts oder Kosten | ja | Ausgeführt unter Linux: läuft nur auf Aufruf, öffnet keine Verbindung. „Minimap nötig für“ steht nur noch in hilfe und stand. |
| 6. Status auch als Wort | ja | Ausgeführt unter Linux: „wartet auf lager/09 (fehlt)“, „offen, Entwurf“, „veröffentlicht“, „Inhalt: unverändert“. |
| 7. Brechende Änderungen richtig und vollständig | ja | Ausgeführt und verglichen: Die JSON-Schlüssel aller 13 Befehle stimmen mit dem Abschnitt „Projekt-Kit“ in docs/breaking-changes.md überein, ebenso die probierten Exit-Codes 0, 1 und 2. |
| 8. Grenzen, offene Kriterien und Haken ehrlich | nein | Am Code gelesen: Kein Kriterium in geteilte-domaene/10 und 12 bis 17 ist abgehakt, die Kommentare nennen Abweichungen offen. Aber KIT-27 (P0), KIT-15, KIT-23 und KIT-24 (P1) stehen nirgends im Stand, und baubericht.md nennt „kein P0 oder P1 offen“. Auch die Grenze zu Azure DevOps fehlt in docs/projekt-kit.md und im Ticket (KIT-29). |
| 9. Daten bestehender Nutzer verträglich | ja | Test mit Attrappe: pr-record-app.test.ts und pull-request-record.test.ts grün. Eine Akte der Fassung 4 lehnt das Kit ab, statt falsch zu antworten. persist lehnt neu ab, was sich danach nicht wieder läse. KIT-27 habe ich mit dem Code beider Stände nachgestellt: auf origin/main gleich. |

### ECS über Katalog, CLI und MCP: frei

ECS-1 bis ECS-6 und REL-48 bis REL-52 sind am Commit weg. ECS-7 bleibt als benannte Grenze mit Folgeticket studio-ecs/67; still überschrieben wird nichts. Jede Schreibweise von minimap ecs, die ich mit dem selbst gebündelten Programm probiert habe, fragt die App oder lehnt die Eingabe ab. Keine meldet mehr Erfolg, ohne zu speichern.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem aus dem Plan | ja | Test mit Attrappe: face-parity.test.ts (89 Tests) grün, gleiche Antwort über Tor, CLI, HTTP und stdio. Ausgeführt unter Linux ohne App: ecs edit und explain mit JSON-Argument enden mit app-not-running, die alte Form mit expectedRevision mit invalid-input. |
| 2. Für sich nutzbar ohne spätere Meilensteine | ja | Test mit Attrappe: ecs-handlers, ecs-model und face-parity grün, ohne offenes Fenster. Voraussetzung ist die laufende App; das steht in Howto und Bruch. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Am Code gelesen: Die Operationen hängen am vorhandenen Server minimap. Keine Hooks, keine Provider-Konfiguration. |
| 4. Vorsichtig mit laufender Arbeit | ja | Test mit Attrappe: veraltete oder doppelte Aufträge enden mit revision-changed und schreiben nichts. Ein offener Entwurf im Studio lässt sich danach nur verwerfen, erst auf Klick; benannt im Howto und in studio-ecs/67. |
| 5. Ruhig, keine unerwarteten Starts oder Kosten | ja | Ausgeführt unter Linux: Das Programm startet die App nie. Die Hilfe von ecs edit warnt vor der wachsenden Historie. Kein Modellaufruf, keine Aktivierung (am Code gelesen). |
| 6. Status auch als Wort | ja | Ausgeführt unter Linux: „Minimap is not running (app-not-running)“, „invalid input (invalid-input)“, dazu Exitcodes 5 und 2. |
| 7. Brechende Änderungen richtig und vollständig | ja | Am Code gelesen und stichprobenweise ausgeführt: Der Eintrag „minimap ecs fragt immer die laufende App“ nennt Vorher, Jetzt, Gründe, Exitcodes und Weg für Skripte. ecs_edit wird am Server studio zu ecs_draft, ebenfalls mit Eintrag. Die Fassung ist 1.6, auf main 1.5. |
| 8. Grenzen, offene Kriterien und Haken ehrlich | ja | Am Code gelesen: Kein Haken gesetzt. Ticket 35 nennt das offene Kriterium zu den Abos samt agenten-zugriff/38 und 42. Das Howto sagt jetzt „Ohne laufende App antwortet heute keine Operation“. |
| 9. Daten bestehender Nutzer verträglich | ja | Test mit Attrappe: ecs-model und product-definitions.load grün. Geschrieben wird über den vorhandenen Weg in dieselbe Datei (am Code gelesen). Keine Probe mit einer Modelldatei aus einer alten Version. |

### Skill factory samt Leitstand: frei

Der Skill startet Fachbereiche erst nach einer Absprache, bindet jede Abweichung von AGENTS.md an das Ja des Nutzers und lässt Bereitsetzen, Mergen, Tore und Tickets schließen bei ihm. FACTORY-1 bis 34 führt das Review als erledigt; mehrere davon habe ich selbst bestätigt. In den Dateien steht kein Sitzungslink und kein Kostenbetrag. In älteren Commits stehen aber zwei Geldbeträge und fünf Sitzungslinks; die Übertragsanleitung nennt nur einen Betrag. Ich halte das Paket dafür nicht auf, weil die Anleitung ohnehin vor dem Push das Ja des Nutzers verlangt. Dieses Ja muss beide Beträge umfassen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Problem (kein Punkt des Plans, Wunsch des Nutzers) | ja | Am Code gelesen: Abschnitt 1 grenzt gegen implement-ticket, implement-feature und run-value-stream ab. Ausgeführt unter Linux: Der Leitstand nennt Stand, Hindernisse und offene Fragen. |
| 2. Für sich nutzbar | ja | Ausgeführt unter Linux: Der Weg „Eigenes Vorhaben ohne Factory“ aus docs/howto/leitstand.md ergibt Seite und PDF, pruefen meldet nichts Auffälliges. |
| 3. Zurückhaltend, hebt keine Projektregel auf | ja | Am Code gelesen: Zwei Ausnahmen zu AGENTS.md (mehrere Sitzungen an einem Pull Request, check:push nur vor bestimmten Pushes) stehen in SKILL.md, Schritt 3, als Frage an den Nutzer; ohne Ja gilt AGENTS.md. departments.md bindet den Satz dazu ebenso daran. |
| 4. Vorsichtig mit laufender Arbeit | ja | Am Code gelesen: ein Schreiber je Branch, kein Push mit Gewalt, keine fremden Branches; der Vorflug sucht einen laufenden Autopiloten. |
| 5. Startet nichts ohne Ja, keine unerwarteten Kosten | ja | Am Code gelesen: Sitzungen erst nach Schritt 3 „Agree once“, der auch die Kosten nennt. Die Vorlage .minimap/templates/factory.md fragt zuerst. Rest: Der Vorflug pusht schon vorher einen Branch und startet einen Subagenten, siehe Befund. |
| 6. Status auch als Wort | ja | Ausgeführt unter Linux: „Braucht dich“, „geplant“, „Hält: Eins (P0, niemand)“. |
| 7. Brechende Änderungen | entfällt | Am Code gelesen: neues Werkzeug für die Entwicklung, kein Vertrag für Nutzer der App. |
| 8. Grenzen ehrlich, nichts Privates | ja | Suche über den Diff zu origin/main: kein Sitzungslink, kein Geldbetrag in .claude/skills/factory, scripts/leitstand oder .scratch/architecture. baubericht.md und docs/howto/leitstand.md nennen den Ort der Laufdatei. Die Commit-Historie enthält Privates, siehe Befund. |
| 9. Daten bestehender Nutzer verträglich | entfällt | Am Code gelesen: Der Leitstand schreibt nur lauf.json und den angegebenen Ordner. Ausgeführt: Ein P0 mit gleicher Kennung in einem zweiten Paket geht nicht verloren (FACTORY-21, 34). |
| Page Widgets: nur Dokument, ehrlich als Idee | ja | Am Code gelesen: „Stand: Ideation“, keine Tickets, Wunsch des Nutzers und Vorschläge getrennt, Problem und Hypothese als Annahme bezeichnet. |

#### REL-88 · P2 · kit · hält auf · auf main: nein: Vier bekannte Fehler aus main haben hier kein Ticket, der Baubericht nennt keinen offenen P0 oder P1

- **Stelle:** .scratch/architecture/specs/baubericht.md, Tabelle „Pakete in M1“, Zeilen „Projekt-Kit, die Leser“ und „die Befehle“; fehlende Tickets native-pull-requests/29, reliability/17, design-studio/41, agent-inbox/66
- **Grund:** KIT-27 (P0): Eine Akte mit fehlerhaftem YAML verliert beim Speichern Felder, die Funktion meldet Erfolg. Mit writeRecord beider Stände selbst nachgestellt: hier und auf origin/main gleich. KIT-15, 23 und 24 (P1) sind laut Review auf main gleich. E279 lässt solche Fehler nur durch, wenn sie ein Ticket haben und offen genannt sind. In diesem Commit gibt es keins davon, und der Baubericht sagt „kein P0 oder P1 offen“. Der Nutzer entscheidet nach diesem Bericht über den Push; eine Lücke mit Datenverlust bliebe ihm verborgen.
- **Vorschlag:** pr-369/fehler-aus-main mergen (nur Dokumente, laut Review mergebar) und im Baubericht die vier Fehler mit Ticket und „auf main gleich“ nennen. E279 in den Plan aufnehmen, dort endet die Tabelle bei E277. Danach genügt eine Prüfung des Unterschieds.

#### KIT-27 · P0 · kit · hält nicht auf · auf main: ja, gleich: Speichern einer Akte mit fehlerhaftem YAML verliert Felder

- **Stelle:** src/main/pull-requests/files.ts (persist), src/main/pull-requests/records.ts (writeRecord), src/shared/pull-request-record.ts (faultyYaml)
- **Grund:** Selbst nachgestellt: Kopf mit „}“, darunter „notiz: wichtig“. parseRecord liest den Rest, writeRecord mit neuer Stufe schreibt ohne notiz. Mit dem Code von origin/main dasselbe Ergebnis. Selten, denn die Akte muss schon fehlerhaft sein.
- **Vorschlag:** Wie in native-pull-requests/29 auf pr-369/fehler-aus-main: bei faultyYaml nicht speichern und den Grund zeigen.

#### KIT-29 · P2 · kit · hält nicht auf · auf main: nein: Eine Akte aus Azure DevOps heißt im Kit „unbekannte Fassung“, daneben steht „Keine Akten“

- **Stelle:** scripts/project-kit/files.ts (problemWords), scripts/project-kit/pull-requests.ts:121 bis 133, docs/projekt-kit.md
- **Grund:** Selbst nachgestellt mit fassung-4-azure.md: stand und prs sagen „Keine Akten unter .minimap/pull-requests“, darunter „hat eine unbekannte Fassung“, Exit 1. Die App kennt die Fassung. Die Grenze steht nur in einem Codekommentar. Hinnehmbar, weil das Kit ablehnt statt falsch zu antworten und Azure DevOps gerade erst in main kam.
- **Vorschlag:** Eigener Grund wie „gehört zu Azure DevOps, das Kit kennt nur GitHub“ und ein Satz in docs/projekt-kit.md. Das Ticket geteilte-domaene/18 vom Branch pr-369/einordnung-336 übernehmen.

#### REL-89 · P2 · factory · hält nicht auf · auf main: nein: Geldbeträge und Sitzungslinks bleiben in der Commit-Historie; die Übertragsanleitung nennt nur einen Betrag

- **Stelle:** Commits 2c001753d2, cb70ecfb91, 93ebccc5eb, b63e50e00c und 6e0c2ec4f3 (.scratch/architecture/factory/lauf.json); frühere Fassung von .claude/skills/factory/SKILL.md; Punkt „In der Historie sichtbar“ in uebertrag-369.md auf pr-369/release
- **Grund:** Selbst nachgesehen: lauf.json enthält in 6e0c2ec4f3 „usd: 505“, die Adresse des Leitstands und fünf Sitzungslinks. Eine frühere SKILL.md nennt rund 290 USD. Die Anleitung beschreibt lauf.json nur mit Links und sagt, der Nutzer habe dieser Datei zugestimmt. Vom Betrag darin weiß er danach vielleicht nichts. Im öffentlichen Projekt ist das nicht zurückzuholen. Kein Halt, weil die Anleitung vor dem Push ohnehin sein Ja verlangt.
- **Vorschlag:** In uebertrag-369.md den Betrag 505 USD ergänzen und dem Nutzer vor dem Push beide Beträge und die Links zeigen.
- **Frage an den Nutzer:** Dürfen beide Geldbeträge, die Sitzungslinks und die Adresse des Leitstands dauerhaft in der öffentlichen Historie stehen? Wenn nein, muss der Stand vor dem ersten Push ohne diese Commits neu aufgebaut werden.

#### REL-90 · P2 · factory · hält nicht auf · auf main: nein: Der Vorflug der Factory pusht und startet einen Subagenten, bevor der Nutzer zugestimmt hat

- **Stelle:** .claude/skills/factory/SKILL.md, Abschnitt 2 (Schritte 1 und 2) vor Abschnitt 3 „Agree once“
- **Grund:** Der Skill legt pr-<n>/stand auf dem Server an und lässt einen Wegwerf-Schreiber committen. Erst danach fragt er nach Branches und Kosten. Der Umfang ist klein, und der Nutzer hat die Factory selbst verlangt; Sitzungen startet sie erst nach der Absprache.
- **Vorschlag:** Vor Schritt 1 einen Satz mit Ja oder Nein: Ich lege den Branch an und probiere einen Schreiber aus.

#### REL-91 · P2 · factory · hält nicht auf · auf main: nein: learned.md nennt einen Verbrauch, obwohl der Skill das ausschließt

- **Stelle:** .claude/skills/factory/learned.md, zweite Zeile der Tabelle („about 224,000 tokens without code“)
- **Grund:** SKILL.md sagt, was ein Lauf verbraucht, stehe nur in der Laufdatei, nie im Skill oder Pull Request. Die Zahl verrät keinen Geldbetrag, widerspricht aber der eigenen Regel.
- **Vorschlag:** „two writers without any code“ ohne Zahl schreiben.

#### ECS-7 · P2 · ecs · hält nicht auf · auf main: nein: Nach einer Änderung durch einen Agenten lässt sich ein offener Entwurf im Studio nur verwerfen

- **Stelle:** src/renderer (canSave in ProductStudio.vue, load in use-product-document.ts); Folgeticket .scratch/studio-ecs/issues/67-entwurf-nach-agentenaenderung.md
- **Grund:** Weiter offen und so benannt. Nichts wird still überschrieben, verworfen wird erst auf Klick. ecs.edit verlangt die Stufe „Steuern“, die der Nutzer selbst erteilt. Howto und Ticket beschreiben den Fall.
- **Vorschlag:** studio-ecs/67 einplanen, bevor Agenten das Modell regelmäßig ändern.

**Nicht geprüft:**

- CI-Lauf auf 263e379c2 und das Urteil des Reviews zum Schnitt (prüft die Release-Sitzung)
- macOS und Windows, auch die Schreibweisen von minimap ecs in cmd.exe und PowerShell
- minimap ecs gegen eine laufende App: nur ohne App ausgeführt, sonst über Tests mit Attrappe
- Der Abbruch des App-Programms mit ecs unter Linux ohne Display, wie im Bruch beschrieben
- Eine Modelldatei des Studios aus einer alten Version
- KIT-15, KIT-23 und KIT-24: Messwerte und „auf main gleich“ aus dem Review übernommen, nicht selbst gemessen
- Leitstand: 4 der 14 Testdateien gefahren; das PDF entstand, sein Aussehen und die Seite im Browser habe ich nicht angesehen
- FACTORY-35 und FACTORY-36 (P2, laut Review offen) nicht nachgestellt
- Der Skill factory in einem echten Lauf und seine Fälle in evals.json
- Ob die Sitzungslinks und die Adresse des Leitstands für Fremde öffnen
- Die Zustimmung des Nutzers zur Laufdatei in der Historie: nur in uebertrag-369.md gelesen
- Die Quellen im Vergleich der Page Widgets

## Prüfer ux-agent

Das Paket „agent“ ist aus Sicht der UX frei. Geprüft auf 263e379c2, überwiegend in der laufenden App mit nachgebautem Claude.  **Weg, selbst nachgestellt:** - REL-3: Mit angemeldetem Claude kommt jede Antwort, auch mit dem Server minimap, Token und view_show. - AGENT-3: Pause und Notstopp halten den Agenten an, „Fortsetzen“ holt Wartendes nach. - REL-4: Der Stand steht als Wort unter der Nachricht, mit „Stoppen“. - AGENT-2, AGENT-4, AGENT-5, REL-1, REL-6, REL-7 und REL-8.  AGENT-6 ist nur durch Unit-Tests belegt; AGENT-1 liegt außerhalb dieses Gebiets und wurde hier nicht geprüft. Kriterium 6 von Ticket 71 ist in der App belegt.  **Offen, alles P2, nichts hält auf:** - Neu: Nach dem Löschen eines Projektprofils assistant fehlt „Minimap“ in der Oberfläche, bis im Projekt etwas passiert. - Neu: Kommt so ein Profil während eines Gedankens dazu, bleiben „in Arbeit“ und „Stoppen“ bis zu dessen Ende stehen. - Bekannt: REL-5, AGENT-28 und AGENT-39, jeweils in der App bestätigt.  Für keinen dieser Punkte fand ich im Stand ein Ticket. Bilder: Bild schnitt-agent/

### Mitgelieferter Agent: frei

Alle früher aufhaltenden UX-Befunde (REL-3, AGENT-3, REL-4) und AGENT-2 und AGENT-4 sind in der laufenden App auf 263e379c2 nachgestellt weg; AGENT-6 ist nur über Unit-Tests belegt. Der Agent antwortet mit nachgebautem Claude und den Vorgaben der App, samt Token und dem Werkzeug view_show. Kriterium 6 von Ticket 71 (Status als Wort, „Warum?“) ist in der App belegt. Übrig bleiben P2 an seltenen Wegen, jeder mit einem Ausweg. Der auffälligste ist neu: Nach dem Löschen eines Projektprofils assistant fehlt „Minimap“ in der Oberfläche, bis etwas im Projekt passiert. Er hält nicht auf, weil er ein eigenes Profil mit genau dieser Kennung voraussetzt, keine Daten verliert und mit „Pausieren“ und „Fortsetzen“ endet.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Laufende App Linux (npm run live, nachgebautes claude, Vorgaben): Frage, schlichte Notiz und Folgenachricht bekommen je eine Antwort (15-antworten.png). Der Turn startet mit Server minimap und MINIMAP_AGENT_TOKEN; ein nachgebauter Client ruft view_show und bekommt „Seite · inbox“ (17-view-show.png). „Stoppen“ bricht nur diese Nachricht ab, die nächste läuft (16-gestoppt.png). „Pausieren“: Der laufende Gedanke endet, kein neuer startet; nach „Fortsetzen“ werden beide wartenden Nachrichten beantwortet. Notstopp: unter 1 s „abgebrochen“, kein neuer Lauf bis zum Fortsetzen (30-nach-notstopp.png, 32-nach-fortsetzen.png). Eine Notiz an Minimap und Prüferin startet nur Minimap. Ein Projektprofil assistant kommt dazu: Minimap ruht sofort (54-profilwechsel.png). Neustart nach hartem Ende mit dem Bau aus build:e2e: „Durch Neustart unterbrochen“, die wartende Nachricht wird einmal beantwortet (71-nach-neustart.png). E2E Linux: agent-antwortet.e2e.mjs 5 von 5 grün. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Laufende App Linux: leer 02-inbox-leer.png; in Arbeit und wartet 12-vorgemerkt.png; Fehler „gescheitert · Limit erreicht“ 27-limit.png, dazu „Ausgang unklar“; ohne Anbieter eine Antwort mit Ansicht und „Für Antworten Claude Code anmelden“ 07-antwort-ohne-anbieter.png; pausiert 24-pausiert-spaeter.png; Ordner während der Antwort gesperrt: Die Antwort kommt danach von selbst (72-, 73-*.png); Öffnen bei gesperrtem Ordner heilt danach ohne Neuladen (74-offen-mit-sperre.png). Offene P2: AGENT-28, AGENT-39 und der neue Befund zum gelöschten Projektprofil. |
| 3. Tastatur und Fokus | ja | Laufende App Linux mit echten Tasten: Enter öffnet das Detail, der Fokus steht auf „Schließen“, Tab läuft im Dialog um, Esc gibt ihn an die Zeile zurück. „Warum?“ öffnet mit Enter bei sichtbarem Fokusring (09-warum-offen.png). „Stoppen“ geht mit Enter, danach liegt der Fokus auf der Nachricht. Strg+Enter sendet in Dialog und Composer. „Claude Code anmelden“ führt den Fokus auf die Überschrift „Anbieter / Konten“. Esc in der Notstopp-Frage gibt den Fokus an den Knopf zurück. |
| 4. Schmale Breite | ja | Laufende App Linux: Chat mit laufender und wartender Nachricht bei 820, 600 und 420 px, Verzeichnis und Detail bei 420 px (38-schmal-bogen.png). Gemessen: Keine Statuszeile und kein Composer läuft über oder ragt hinaus. |
| 5. Hell und dunkel | entfällt | Am Code gelesen: Die App hat nur die dunkle Oberfläche (src/renderer/src/styles/tokens.css:55 color-scheme dark; Zeile 239 hell nur für die Leseansicht von Dateien). Der Diff origin/main..HEAD fügt unter src/renderer keine feste Hexfarbe hinzu. Dunkel in allen Bildern geprüft. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Laufende App Linux in beiden Sprachen (34-en-chat.png, 33-en-detail.png). Am Code gelesen: Texte in src/shared/i18n/{de,en}/inboxProfile.ts und agent-messages.ts, „Big-Brain“ in keinem sichtbaren Text. „Seite · Inbox“ statt der rohen Kennung, „dich“ statt human:owner, Beschreibung vorhanden. „Minimap“ steht in Seitenleiste, Liste, Chat, Verzeichnis, Detail und Composer; nur solange der Stand des Agenten fehlt, erscheint „assistant“ (Befund). Test mit Attrappe: shown-view.test.ts grün. |
| 7. Status auch als Wort | ja | Laufende App Linux: im Chat „in Arbeit“, „wartet“, „abgebrochen“, „gescheitert“ mit Grund; Verzeichnis und Detail „Wartet“, „Denkt“, „Claude Code ausgefallen: Limit erreicht“, dazu „Warum?“ mit Schritten (14-detail-denkt.png, 28-verz-limit.png). Damit ist Kriterium 6 von Ticket 71 belegt. Bei der Pause stehen „Pausiert“ im Kopf und „Inbox angehalten“ am Composer und in der Statusleiste. Test mit Attrappe: InboxAgentWork, InboxDirectory und runtime-pause grün. |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes | entfällt | Am Diff gelesen: package.json bekommt nur leitstand, kit:build und test:kern, alle aus anderen Paketen. Das Paket agent bringt keinen Befehl für den Nutzer. |

#### REL-92 · P2 · agent · hält nicht auf · auf main: nein: Nach dem Löschen eines Projektprofils assistant fehlt „Minimap“ in Verzeichnis und Empfängern

- **Stelle:** src/main/ipc/routes/minimap-agents.ts (send nur bei onChange); src/main/agents/runtime.ts (wake wird bei einer Änderung der Profile nicht gerufen); src/renderer/src/stores/inbox-agents.ts
- **Grund:** Zweimal in der App nachgestellt. Las das Fenster die Agenten, während .minimap/agents/assistant.md da war, ist seine Liste leer. Wird die Datei gelöscht, meldet der Hauptprozess nichts: minimapAgents.list() nennt Minimap wieder, das Fenster zeigt aber 15 bis 20 s später und nach Seitenwechsel weiter „Keine Treffer“. Es gibt keinen Empfänger und, ohne andere Agenten, keinen Knopf „Neue Unterhaltung“ (60-minimap-fehlt.png). Alte Chats heißen „assistant“ (56-profil-weg.png), zurückgehaltene Nachrichten bleiben ohne Wort liegen. Es endet mit einer Nachricht an einen anderen Agenten oder mit „Pausieren“ und „Fortsetzen“. Hält nicht auf: seltener Auslöser, kein Datenverlust, Ausweg vorhanden.
- **Vorschlag:** Ändern sich die Profile des Projekts, die Agenten der Umgebung wecken und den Stand neu senden. Test: Fenster mit Profil laden, Profil löschen, Minimap steht wieder zur Wahl.

#### REL-93 · P2 · agent · hält nicht auf · auf main: nein: Kommt ein Projektprofil assistant während eines Gedankens dazu, bleibt „in Arbeit · Stoppen“ stehen

- **Stelle:** src/main/agents/runtime.ts (instancesFor, overview); src/main/ipc/routes/minimap-agents.ts
- **Grund:** In der App nachgestellt: Ab dem neuen Profil liefert overview nichts mehr, das Fenster zeigt den alten Stand aber noch 8 s, bis zum Ende des Gedankens, und „wartet“ für eine Nachricht, die der Agent nicht mehr nimmt. Danach steht dort „angehalten · Empfänger nicht erlaubt“ vom neuen Profil (54-profilwechsel.png).
- **Vorschlag:** Mit derselben Meldung bei geänderten Profilen lösen und einen noch laufenden Gedanken bis zu seinem Ende weiter nennen.

#### REL-5 · P2 · agent · hält nicht auf · auf main: nein: Nach dem Anmelden steht am Agenten weiter „Claude Code anmelden“

- **Stelle:** src/main/agents/runtime.ts (BRAIN_SHOWN_MS, overview); src/main/app/minimap-agents-parts.ts (connected)
- **Grund:** In der App nachgestellt: Die Einstellungen zeigen „angemeldet“ (10-einstellungen.png), das Detail bietet weiter die Anmeldung an, bis die nächste Nachricht kommt. Die nächste Nachricht wird richtig mit Claude beantwortet. Am Code gelesen: Auch bei Regel oder Sperre des Kontos heißt es „anmelden“ (AGENT-30).
- **Vorschlag:** Beim Öffnen des Verzeichnisses und nach einer Änderung der Anmeldung neu fragen und den Grund getrennt nennen.
- **Frage an den Nutzer:** Was soll dort stehen, wenn der Nutzer angemeldet ist, aber eine Regel oder das Konto Claude sperrt? Empfehlung: „Claude Code ist in diesem Projekt nicht verfügbar“.

#### AGENT-28 · P2 · agent · hält nicht auf · auf main: nein: In der Pause geschriebene Nachrichten tragen kein Wort, und das Verzeichnis zeigt „Wartet“ statt „Pausiert“

- **Stelle:** src/main/agents/runtime.ts (wake überspringt pausierte Chats); src/renderer/src/agent-inbox/agent-work.ts (HELD)
- **Grund:** In der App nachgestellt (24-pausiert-spaeter.png, 24b-verz-pausiert.png): Die vor der Pause geschriebene Nachricht zeigt „wartet“, die danach geschriebene nichts, „Offene Aufträge“ zählt 1 statt 2. Hält nicht auf: „Pausiert“ steht im Kopf, „Inbox angehalten“ am Composer und in der Statusleiste, und nach „Fortsetzen“ werden beide beantwortet.
- **Vorschlag:** Die Pause in den Stand des Agenten geben und unter der Nachricht und im Verzeichnis „Pausiert“ zeigen.

#### AGENT-39 · P2 · agent · hält nicht auf · auf main: nicht geprüft: Bei gesperrtem Ordner nennt das Senden keinen Grund, und Namen fallen auf „assistant“ zurück

- **Stelle:** src/main/agents/runtime.ts (overview ohne Instanz); Composer der Inbox
- **Grund:** In der App nachgestellt mit .git/index.lock: Beim Senden steht nur „Change could not be saved“, der Text bleibt im Feld (62-sperre.png). Öffnet das Fenster während der Sperre, heißt der Agent „assistant“ und fehlt als Empfänger (74-offen-mit-sperre.png). Beides endet mit der Sperre von selbst.
- **Vorschlag:** Den Grund am Feld nennen; für die Kennung assistant ohne Projektprofil immer den Namen Minimap nehmen.

**Nicht geprüft:**

- Antwort eines echten Claude, macOS, Windows und Screenreader
- Pflichtläufe der CI und das Review (prüft die Release-Sitzung)
- AGENT-6 (zweites Fenster eines Worktrees) in der App; nur runtime-worktree.test.ts grün
- AGENT-1 (sehr viele Nachrichten) nicht nachgestellt, nicht UX
- Status „Antwort nicht zugestellt“, „Verhalten fehlerhaft“, „Nicht aktiviert“, „Journal nicht verfügbar“ und „Angehalten“ mit Grund in der App; nur Katalog, Zuordnung und Komponententests
- Vollständige Antwort eines freigegebenen Projektprofils assistant: nach 6 s stand „wartet“, danach nicht weiter verfolgt; die E2E-Journey mit anderen Profilen ist grün
- Rückfrage beim Beenden, während der Agent denkt: kein Bild gelungen, die App wurde hart beendet
- Aktivierung eines Agenten aus dem Projekt (Kriterium 2 von Ticket 71): nicht gebaut, liegt bei Ticket 77
- Der Server minimap startet als root nur mit abgeschalteter Sandbox; der nachgebaute Client setzte das für diese VM selbst
- Beim allerersten Start fand die App statt der Attrappe das echte claude dieser VM und fragte damit nur ihren üblichen Stand beim Start ab; es wurde keine Nachricht gesendet, danach lief alles mit der Attrappe

## Prüfer ux-tueren

Sichere Türen, Gebiet UX, an 263e379c2: frei. In der laufenden App sind REL-27 bis 33 und TUEREN-1 weg. Der Hinweis auf einen ungespeicherten Entzug bleibt stehen, bis er gespeichert ist, auch nach Beenden, Wiedereinschalten und Neuladen des Fensters. Häkchen folgen dem echten Stand, und Fokus, Esc, Datum und Abstände stimmen. 67 gezielte Tests sind grün, 3 übersprungen, weil diese VM kein ::1 kennt. Neu sind drei P2, keiner hält auf: ein erneut gescheitertes „Erneut versuchen“ bleibt ohne sichtbare Rückmeldung, der Hinweis liegt bei offenem QR-Code unter der Falz, und beim Start des MCP-Endpunkts geht manchmal der Fokus verloren (auf main gleich).

### Sichere Türen: frei

Dialog Remote Control und Einstellungen des MCP-Servers sind an 263e379c2 in der laufenden App durchgespielt, auf Deutsch und Englisch, mit echten Schreibfehlern auf der Platte. REL-27 bis REL-33 und TUEREN-1 sind in der App selbst nicht mehr nachstellbar; zu TUEREN-2 ist der Testname gekürzt, den Abstand zeigt das Bild. REL-26 (P1, Beleg mit ::1) gehört zum Produktgebiet und lässt sich hier ohne IPv6 nicht nachstellen. KOPPLUNG-N1 bis N3 betreffen Protokolle, nicht die Oberfläche. Es bleiben drei kleine P2, keiner hält auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Laufende App Linux: aktivieren, falscher Code (401), zwei Geräte koppeln (200), Recht geben, entziehen, Gerät entfernen, erneut versuchen (scheitert, dann gelingt und schreibt die Datei), beenden, wieder einschalten, alle entfernen. MCP: Port belegt, erneut versuchen, läuft (401 über 127.0.0.1 und localhost ohne Token, 200 mit Token), Token erneuern, stoppen, starten. Bilder 01 bis 16 und 40 bis 52 unter Bild schnitt-tueren/, Übersicht bogen1.png bis bogen3.png. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Laufende App Linux: aus (01-aus.png), lädt (02-laedt.png), kein Netz (51-netzfehler.png). Recht nicht gespeichert: Meldung „Recht nicht gegeben: Es ließ sich nicht speichern.“, Häkchen bleibt aus (07, 41; REL-27 und 28 weg). Der Hinweis auf den ungespeicherten Entzug bleibt nach „Weiteres Gerät koppeln“, Schließen und Öffnen, Beenden, Wiedereinschalten und Neuladen des Fensters stehen (10, 12, 14, 15, 50) und verschwindet erst nach dem Speichern (16, 45); REL-29 und TUEREN-1 weg. MCP: ungültiger Port, Port belegt, Portfeld gesperrt bei laufendem Endpunkt (32, 33, 34). Test mit Attrappe: unsaved-withdrawal.test.ts 9 und shares.test.ts 8 grün. |
| 3. Tastatur und Fokus | ja | Laufende App Linux: Enter öffnet, Tab erreicht jeden Knopf, Enter und Leertaste lösen aus. Nach jeder Aktion liegt der Fokus auf dem Knopf oder dem Dialog, Esc schließt sofort und gibt ihn an den Knopf der Titelleiste zurück (REL-30 weg). „Token erneuern“: Esc und Bestätigen geben den Fokus zurück (REL-33 weg). Ausnahme: Start des MCP-Endpunkts, siehe Befund 3; wie auf main, alles bleibt bedienbar. |
| 4. Schmale Breite | ja | Laufende App Linux: Dialog bei 600, 400 und 320 px Fensterbreite im Fenster, senkrecht rollbar, scrollWidth gleich clientWidth (408, 364, 289); Knöpfe brechen mit Abstand um (REL-31 weg; 43-de-schmal-*.png). MCP-Einstellungen bei 480 px ohne waagrechten Überlauf (38-mcp-schmal.png). |
| 5. Hell und dunkel | entfällt | Am Code gelesen: Die App ist immer dunkel, src/main/adapters/electron/app-shell.ts:131 setzt nativeTheme.themeSource = 'dark'. Dunkel ist an allen Bildern geprüft; das Paket führt keine neue Farbe ein. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Am Code gelesen: right-not-granted, removal-unsaved und right-unsaved stehen in src/shared/i18n/de/remote.ts und en/remote.ts, die Komponenten lesen nur t[...]. Laufende App Linux: beide Sprachen gesehen; das Ablaufdatum folgt der Sprache der App („Gültig bis 25.3.2027“, „Expires 3/25/2027“; REL-32 weg). |
| 7. Status auch als Wort | ja | Laufende App Linux: „Freigegeben“ in der Titelleiste; „aus“, „Port belegt“, „läuft auf Port 47692“, „gestoppt“; Ergebnisse der Aufrufe als „Aufrufer unbekannt“ und „Operation unbekannt“ (52-mcp-details.png), auch nach der Umstellung auf die gemeinsame Tabelle der Gründe. |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes | entfällt | Am Diff gelesen: Kein Merge des Pakets seit 683a70344 (4a0d83b60, 0f41309c5, 333d473f8, c2d738441) ändert einen Befehl. Für die Merges davor stützt sich der Punkt auf die frühere Prüfung. |

#### REL-94 · P2 · tueren · hält nicht auf · auf main: nein: Scheitert „Erneut versuchen“ noch einmal, ändert sich im Dialog nichts

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, change() und Template (p v-if="unsaved"); src/main/remote-control/shares.ts, answer() (save)
- **Grund:** In der laufenden App nachgestellt (13-erneut-scheitert.png, auch auf Deutsch bei ausgeschalteter Freigabe): Nach dem Klick stehen derselbe Text und dieselben Knöpfe da, und ein Screenreader bekommt keine neue Meldung. Der Nutzer erkennt nicht, ob der Klick ankam. Hält nicht auf: Der Hinweis stimmt weiter, der Entzug gilt, und es tritt nur bei einem Schreibfehler auf der Platte auf. Der Knopf ist neu im Umbau.
- **Vorschlag:** Nach einem gescheiterten Versuch einen eigenen kurzen Satz zeigen, etwa „Wieder nicht gespeichert.“, und ihn mit dem nächsten Versuch neu setzen.

#### REL-95 · P2 · tueren · hält nicht auf · auf main: nein: Bei offenem QR-Code liegt der Hinweis auf den ungespeicherten Entzug unterhalb des sichtbaren Bereichs

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, Template: role=alert steht nach RemotePanel
- **Grund:** 11-geraet-entfernt.png: Bei 800 px Fensterhöhe, offener Einladung und einem verbliebenen Gerät endet der sichtbare Teil bei „Alle Geräte entfernen und beenden“. Hinweis und „Erneut versuchen“ sieht man erst nach dem Rollen. Hält nicht auf: Der Bereich ist sichtbar rollbar, role=alert ist gesetzt, und der Hinweis bleibt über Schließen und Öffnen erhalten. Es braucht Schreibfehler und offene Einladung zugleich.
- **Vorschlag:** Hinweise über die Geräteliste setzen oder die Zeile mit Hinweis und Knöpfen unten im Dialog festhalten.

#### REL-96 · P2 · tueren · hält nicht auf · auf main: ja, gleich: Beim Starten des MCP-Endpunkts per Tastatur geht der Fokus manchmal verloren

- **Stelle:** src/renderer/src/components/mcp-server/McpEndpoint.vue:87 auf main (:disabled="endpoint.state === 'starting'")
- **Grund:** In der laufenden App landete der Fokus nach „Starten“ beziehungsweise „Erneut versuchen“ zweimal auf der Seite, viermal blieb er am Knopf. Mitgeschnitten: Der Knopf ist 3 bis 14 ms gesperrt, und Chromium nimmt ihm dabei je nach Zeitpunkt den Fokus. git show origin/main zeigt dieselbe Zeile, das Paket ändert in der Datei nur return-focus. Dieselbe Ursache wie REL-30, dort behoben, hier nicht. Auf main am Code gelesen, dort nicht ausgeführt.
- **Vorschlag:** Wie im Dialog Remote Control aria-disabled statt disabled verwenden und den Klick während „startet“ übergehen; dafür ein Ticket im Bereich mcp-server.

**Nicht geprüft:**

- Port nur auf ::1 belegt und der Endpunkt auf ::1: Diese VM kennt kein IPv6, 3 Fälle in loopback.platform.test.ts sind übersprungen. Der genannte CI-Lauf 51788858817 auf f093c737e ist nicht selbst eingesehen; danach änderte der Merge von main (#351) noch Dateien unter src/main/adapters/mcp-http. Die Release-Sitzung sollte den Lauf mit ::1 am Stand 263e379c2 bestätigen.
- Echtes Handy im WLAN: Eine private Adresse war per Preload vorgetäuscht und an 127.0.0.92 gebunden, der App-Code blieb unverändert; gekoppelt wurde mit nachgebauten Anfragen.
- Zwei Fenster gleichzeitig: ersetzt durch Neuladen des Fensters, dazu unsaved-withdrawal.test.ts.
- Systemprompt einer Ollama-Session in den Details: Hier läuft kein Ollama. NativeSystemPrompt.vue ist gegenüber main unverändert, ollama.test.ts ist grün (7 Fälle).
- Ansage durch einen echten Screenreader, 16 gekoppelte Geräte, Firewall-Meldung unter Windows, Verhalten unter Windows und macOS.
- KOPPLUNG-N1 bis N3 (Protokolldateien): gehören zu Produkt und Architektur, nur die geänderten Dateien gesehen.
- Das Verhalten auf origin/main nicht in einer laufenden App verglichen, nur am Code.

## Prüfer ux-terminal

Beide Pakete sind aus UX-Sicht frei, geprüft an 263e379c2.  **terminal:** Der damals aufhaltende Befund TERMINAL-1 ist weg, in der laufenden App nachgestellt. Eine Gemini-Session steht nicht mehr zur Wahl. Bei Entwurf und Rückfrage kommt nichts im Terminal an, und der Dialog sagt es. Workflow, Studio und Handy tippen nur in eine leere Eingabe. Workflow und Studio nennen bei Gemini jetzt den Grund. REL-36 und REL-39 bis 43 sind behoben.  **stand:** Der Rundgang fand nichts, was der Abgleich mit main beschädigt hat. CALM-1 ist live belegt: Während getippt wird, bekommt der Nutzer einen Vorschlag statt eines Ansichtswechsels.  Übrig sind sechs P2, keiner hält auf. Zwei verursacht das Paket terminal: Die Frage geht verloren, wenn man der neuen Meldung folgt, und bei belegtem Ordner steht der Anbietergrund erst später da. Vier treten auf main genauso auf.  Bilder: Bild schnitt-terminal/. Die Live-App ist beendet, der Arbeitsbaum ist unverändert.

### Auftrag ins Terminal, Kern abgesichert: frei

TERMINAL-1 ist am Commit 263e379c2 in der laufenden App weg: Eine Gemini-Session ist bei „Agent fragen“ kein Ziel mehr. Bei Entwurf und Rückfrage kommt nichts im Terminal an, und der Dialog sagt es. REL-36, 39, 40, 41, 42 und 43 sind ebenfalls behoben und selbst nachgestellt. Offen bleiben nur P2, die nicht aufhalten. sessions/94, Kriterium 2 bleibt nach E255 offen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Laufende App Linux mit nachgebauten claude und agy. „Agent fragen“: leere Eingabe eingefügt ohne Enter; Entwurf und Rückfrage: kein Byte in der PTY; Gemini steht nicht in der Liste (11-entwurf.png, 12-rueckfrage.png, 13-leer.png). Prüfnotizen nutzen dieselbe Komponente ReviewHandoff. Workflow an Claude Code: eingefügt und gesendet (57-en-wf-claude-ok.png). Studio: wartet hinter dem Entwurf und sendet, sobald die Eingabe leer ist (49-studio-wartet.png, 49b-studio-gesendet.png). Handy: gesendet (70-handy-ok.png). Bilder unter Bild schnitt-terminal/. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Laufende App Linux. Gesperrt mit Grund: Studio „Session zuordnen“ (32-zuordnen.png), Workflow-Inspektor „Legende zeichnen · Eingabe im Terminal nicht erkannt“ (Auswahl ausgelesen). Fehler mit Grund: Studio-Zeile (34-studio-gemini.png), Workflow-Lauf „Nothing sent …“ und Beleg „No session, the step failed. Nothing sent.“ (47-en-grund.png), Weitergabe (11-entwurf.png). Handy: Bei einem Entwurf fehlt „Send“, übrig bleibt „Insert text“ (68-handy-entwurf.png). |
| 3. Tastatur und Fokus | ja | Laufende App Linux. „Session zuordnen“ mit Enter geöffnet: Nach Esc und nach „Abbrechen“ liegt der Fokus wieder auf dem Knopf (REL-43 weg). „Agent fragen“: Tab läuft im Kreis durch alle Bedienelemente, nach einer Ablehnung bleibt der Fokus auf „Im Terminal einfügen“, nach Esc liegt er im Dokument. |
| 4. schmale Breite | ja | Laufende App Linux. Weitergabe bei 320 px mit der neuen Meldung, der Dialog scrollt (15-schmal-320.png). Handyseite bei 360 px mit dem neuen Grund (67-handy-raute.png). Studio-Zeile in der Seitenleiste bricht sauber um (34-studio-gemini.png). |
| 5. hell und dunkel | ja | Dunkel auf allen Bildern. Am Code gelesen: Die Oberfläche ist nur dunkel. Das neue CSS ist die Regel `.reason` in StudioHandoffStrip.vue und nutzt Tokens (`--red`, `--text-s`). |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Diff von src/shared/i18n gelesen: notEmpty, insertHint, command, notSent, sessionUnsupported und unsupported-session stehen in de und en. In der App deutsch gesehen: 11, 32 und 34; englisch: 47-en-grund.png und 67-handy-raute.png. In den geänderten Komponenten steht kein fester Text. |
| 7. Status auch als Wort | ja | Laufende App Linux: „frei“ und „ready“ neben dem Punkt, „Held back“, „Waiting“ und „Sent“ im Studio, „Failed“, „Blocked“ und „Unknown“ am Lauf (34, 47, 49, 55-entwurf-stand.png). |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes | ja | Selbst ausgeführt: record-prompt-screen.mjs mit `--help` ergibt Exit 0; falscher Schalter und fehlende Argumente ergeben einen Satz mit Aufrufzeile und Exit 2, ohne Stacktrace (REL-42 weg). Für ein fehlendes Programm mit gültiger Datei und für `test:kern` stützt sich das auf Tests und Ticket, nicht auf einen eigenen Lauf. |

### Der Schnitt als Ganzes: frei

Der Diff gegen origin/main ändert unter src/renderer nur 45 Dateien. Ohne Paket sind dabei nur CALM-1 (drei Composables), STUDIO-1 und `return-focus` am Dialog zum Erneuern des Tokens. CALM-1 ist in der laufenden App belegt, der Rundgang durch 13 Bereiche und die Folgeseiten blieb ohne Fehler in der Konsole des Fensters. Gefunden wurden nur P2, die auf main genauso auftreten oder ein Ticket haben.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Laufende App Linux. Rundgang: Workspace, Feature Backlog, Board, Ticket, Releases (#284), Inbox, Workflows, Vorlagen, Autopiloten (#333), Whiteboard angelegt (#79), Arbeitsstände, Pull Requests, Azure DevOps (#336), Studio, Produktmodell (#351), Projektkarte, Systemmonitor, Import, Einstellungen (B1.png bis B4.png). CALM-1 mit dem Programm `minimap`: ohne Eingabe `shown`, mit laufenden Tasten `suggested`, und die Ansicht blieb. workflows/78: Vorschlag über die Kommandozeile erscheint als „Vorschlag von probe“ (747-vorschlag.png). |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Laufende App Linux: leere Zustände von Inbox, Whiteboards, Releases, Pull Requests und Arbeitsständen; Zugriffsanfrage „Zugriff erteilen“ (743-freigabe.png). STUDIO-1: Test mit Attrappe, StudioHandoffStrip.test.ts 10 von 10 grün; der Wettlauf selbst nicht live. |
| 3. Tastatur und Fokus | ja | Laufende App Linux: „Prüfen“ mit Enter öffnet den Dialog mit Fokus im Namen, nach Esc liegt der Fokus wieder auf „Prüfen“. Tests mit Attrappe: use-window-key.test.ts 10 und agent-steering.hands.test.ts 26 grün. |
| 4. schmale Breite | ja | Laufende App Linux: Workflows mit Autopiloten und Vorschlag bei 380 px, kein Knopf ragt hinaus (749-schmal.png). Die übrigen Seiten sind im Renderer unverändert gegenüber main (git diff). |
| 5. hell und dunkel | entfällt | git diff origin/main HEAD -- src/renderer/src/styles ist leer, und zu keinem Paket gehört eine Änderung an CSS. Dunkel auf allen Bildern gesehen. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Katalogdiff gegen origin/main gelesen: Jeder neue Eintrag steht in de und en und gehört zu einem Paket; der Abgleich hat keinen Text von main verloren. Rundgang auf Deutsch, Workflows, Studio und Remote Control auch auf Englisch. |
| 7. Status auch als Wort | ja | Laufende App Linux: „Vorschlag von probe“, „probe steuert“, „Aus“, „frei“, „Wartet“, „Blockiert“. |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes | ja | `minimap` aus dem Commit gebaut und gegen die laufende App ausgeführt: `--help` 0, unbekannter Befehl 2, ungültige Eingabe „Eingabe ungültig: --view (invalid-input)“ 2, fehlender Zugriff 3, nicht gefunden 4, unbekannte Quelle 1, je mit kurzem Text. |

#### REL-97 · P2 · terminal · hält nicht auf · auf main: nein: „Agent fragen“: Wer der neuen Meldung folgt, verliert seine Frage

- **Stelle:** src/shared/i18n/de/review-handoff.ts (notEmpty); Dialog `.review-question` mit src/renderer/src/components/preview/ReviewHandoff.vue
- **Grund:** In der laufenden App ausgeführt: Die Meldung sagt „Leere die Eingabe …, dann noch einmal einfügen“. Der Dialog ist modal, das Terminal also erst nach dem Schließen erreichbar. Beim erneuten Öffnen ist das Feld für die Frage leer. Hält nicht auf: Es wird nichts Falsches gesendet, und „Auftrag kopieren“ sichert den Text.
- **Vorschlag:** Die Frage zur selben Stelle bis zum Einfügen behalten, oder in der Meldung auf „Auftrag kopieren“ verweisen.

#### REL-39 · P2 · terminal · hält nicht auf · auf main: nein: Workflow an Gemini: Läuft eine andere Session im Ordner, rät der Lauf erst zum Warten, obwohl der Anbieter nie geht

- **Stelle:** src/main/app/workflow-session-delivery.ts (sendExisting); Prüfung der belegten Arbeitskopie davor
- **Grund:** In der laufenden App gesehen (45-lauf.png): „Ein anderer Auftrag belegt die Arbeitskopie. Wiederhole den Schritt, sobald der Ordner frei ist.“, daneben „Ausgang offen“. Der Grund `unsupported-session` erscheint erst bei freiem Ordner. Im Ticket sessions/94 als unverändert benannt. Der Inspektor sperrt solche Sessions jetzt schon beim Entwerfen, darum trifft es nur ältere Definitionen.
- **Vorschlag:** Den Anbieter vor der belegten Arbeitskopie prüfen, als Folgearbeit.

#### REL-98 · P2 · terminal · hält nicht auf · auf main: ja, gleich: Workflow an Claude Code mit halb getipptem Entwurf endet als „Ungeklärt“, obwohl sicher nichts gesendet wurde

- **Stelle:** src/main/terminal/deliver-prompt.ts (deliverPrompt); src/main/app/workflow-session-delivery.ts (`delivered ? … : uncertain`)
- **Grund:** In der laufenden App ausgeführt: Kein Byte kam in der PTY an. Der Lauf zeigt „Unknown“ und verlangt „Confirm completed“ oder „Confirm failed“, ohne die Ursache zu nennen (55-entwurf-stand.png). Auf origin/main steht dieselbe Rückgabe `false` und dasselbe `uncertain` (git show und git diff gelesen).
- **Vorschlag:** `deliverPrompt` unterscheiden lassen, ob schon geschrieben wurde, und vor dem Schreiben mit eigenem Grund scheitern, etwa „Eingabe nicht leer“.

#### REL-99 · P2 · stand · hält nicht auf · auf main: ja, gleich: Import & Sync verdeckt einen Teil der Statusleiste

- **Stelle:** src/renderer/src/components/outside-import/ImportView.vue:47-53
- **Grund:** In der laufenden App gesehen und gemessen (750-import.png): `height: 100%` plus Innenabstand macht den Inhalt 760 px hoch ab y=74, die Statusleiste beginnt bei 770. Branch, Änderungen und Kontingente sind auf dieser Seite verdeckt. `git diff --quiet origin/main HEAD` über den Ordner outside-import ist leer. Außerdem steht dort ein zweites `main` im Hauptbereich.
- **Vorschlag:** `box-sizing: border-box` setzen und das innere `main` durch ein `div` oder `section` ersetzen. Eigenes Ticket.

#### REL-100 · P2 · stand · hält nicht auf · auf main: ja, gleich: Kontextzeile im Composer nennt einfache Seiten nur mit ihrer Kennung („Seite · Seite · settings“)

- **Stelle:** rechte Seitenleiste, Kontextzeile; Text wie `viewText` in src/shared/agent-api/view-text.ts
- **Grund:** In der laufenden App gesehen (740-zugriff.png „settings“, 750-import.png „imports“). Der Umbau ersetzt die Kennung nur in der Antwort des mitgelieferten Agenten (src/shared/i18n/shown-view.ts, REL-6). Die Komponente des Composers steht nicht im Diff gegen origin/main.
- **Vorschlag:** Die Seitennamen aus `shown-view` auch für die Kontextzeile nutzen.

#### erweiterungen/96 · P2 · stand · hält nicht auf · auf main: ja, gleich: Nach „Vertrauen zurücknehmen“ läuft geladener Code einer Erweiterung im Fenster weiter

- **Stelle:** src/renderer/src/stores/user-extensions.ts; .scratch/erweiterungen/issues/96-entzogenes-vertrauen-wirkt-sofort.md
- **Grund:** Der Stand enthält zu erweiterungen/96 nur Ticket und Plan (git diff des Merges 2432590ad), keine Behebung. Der Store ist gegenüber origin/main unverändert, also derselbe Zustand. Die Schwere ist aus UX-Sicht gesetzt; ob es sicherheitlich höher wiegt, ist nicht mein Gebiet. Auch dann hielte es nach E279 nicht auf: Das Ticket gibt es.
- **Vorschlag:** In der Beschreibung offen nennen, dass 96 geplant und nicht gebaut ist.

**Nicht geprüft:**

- Echte CLIs von Claude Code, Codex und Gemini: Alles lief mit nachgebauten Programmen.
- Codex im Terminal: Laut Ticket erreicht dort keiner dieser Wege eine Session.
- Prüfnotizen als eigener Weg in der App: nur „Agent fragen“ bedient. Beide nutzen ReviewHandoff und dieselbe Funktion zum Einfügen; dazu liefen use-review-handoff.node.test.ts und TerminalPane.input.test.ts grün.
- STUDIO-1, der Wettlauf beim „Zurückhalten“: nur im Test mit Attrappe. Der Auftrag fürs Studio lag für die Probe von Hand im Journal.
- Handy mit einer Gemini-Session an diesem Commit nicht erneut bedient. Remote Control lief mit vorgetäuschter privater Adresse auf der Schleife, weil der VM eine echte fehlt.
- Der native Bestätigungsdialog des Workflows wurde nicht angesehen; die Probe beantwortete ihn und schrieb seinen Text mit.
- `npm run test:kern` nicht ausgeführt: Diese VM hat Git 2.43, die App verlangt 2.45. Dafür zählt die CI.
- Beenden der Aufnahme mit Strg+] im Kitty-Tastaturprotokoll und ein fehlendes Programm mit gültiger Zieldatei nicht erneut in einer PTY probiert.
- `return-focus` am Dialog zum Erneuern des Tokens nur am Diff gelesen.
- GitHub und Azure DevOps mit echter Verbindung: nur die Seiten ohne Verbindung gesehen.
- Ein früher Start der App wurde wegen Speichermangels der VM beendet (OOM); nach Neustart nicht wieder aufgetreten, kein Befund.
- E2E-Journeys nicht gefahren, die CI nicht geprüft; macOS und Windows nicht.

## Prüfer ux-befehle

Alle drei Pakete sind auf 263e379c2 frei: Kit, ECS und Factory haben im Gebiet Befehle und Seiten keinen aufhaltenden Befund mehr. Der Commit selbst hat aber ein Hindernis aus dem Paket agent: `npm run quality:static` ist rot, Exit 1 mit vier Grenzverletzungen. Ursache ist der letzte Commit, der zwei Tests des mitgelieferten Agenten zu den Tests der Inbox verschob; auf dem Commit davor besteht dieser Block. Weil die Schnellprüfung der CI diesen Befehl aufruft, ist kein grüner Lauf zu erwarten. So darf der Commit nicht übertragen werden.  Die früher aufhaltenden Befunde zur Bedienung habe ich mit kaputten Dateien, an der laufenden App und im Browser nachgestellt, sie sind weg. Neu sind vier P2, die nicht aufhalten.

### Projekt ohne Minimap abfragen: frei

Alle 13 Befehle laufen mit Node 22 und 24 allein in fünf Beispielprojekten und einer Kopie dieses Repositorys. Die früher aufhaltenden Befunde KIT-1 bis 4, SPUR-1 und Leser 1 bis 3 habe ich mit kaputten Dateien nachgestellt: Sie sind weg, jede Antwort kam unter 0,5 s, mit Grund und Exit 1. REL-14 ist weg, der Baubericht nennt Tickets und offene Fehler des Kits. REL-17 bis 23 und KIT-5 bis 7 sind an der Ausgabe behoben. E246 und E254 sind eingehalten. Offen sind nur zwei P2, die nicht aufhalten. Die rote Grenzprüfung am Commit stammt nicht aus diesem Paket.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Selbst ausgeführt unter Linux, Node 22.24 und 24: alle Befehle an der Fixture und an der Kopie des Repositorys (2445 Tickets, je 0,3 bis 8 s bei hoher Last). Die JSON-Ausgaben beider Node-Fassungen sind gleich. Ein Aufruf aus einem anderen Ordner geht. `spur` gibt für den Plan dasselbe aus wie `npm run wertstrom:spur`, bis auf eine Leerzeile am Ende. Ausgaben: Bild schnitt-befehle/kit/fix22.txt, repo22.txt |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Selbst ausgeführt unter Linux (kaputt24.txt, k2.txt im selben Ordner). Leer: Exit 0 mit „Der Ordner .scratch fehlt“. Akte, ENVIRONMENT.md, Profil und workflow.json mit Konfliktmarkern stehen unter „Nicht lesbar“, Exit 1. Verschachteltes YAML, 60 KB offenes XML, A1-A9999999999 und 80.000 offene Kommentare antworten in 0,1 bis 0,5 s ohne Absturz. Ein Ladezustand entfällt, jeder Aufruf antwortet einmal. |
| 3. Tastatur und Fokus | entfällt | Am Code gelesen: scripts/project-kit/run.ts nimmt nur Argumente und gibt Text zurück, keine Eingabe während des Laufs. |
| 4. Schmale Breite | ja | Selbst ausgeführt im Pseudoterminal mit 80 und 40 Spalten. In der Hilfe ist bei 80 Spalten keine Zeile zu lang, die Beschreibung steht unter dem Befehl. Bei 40 bricht das Terminal 15 Zeilen um, nichts fehlt. Listenzeilen mit vielen Blockern bleiben lang. |
| 5. Hell und dunkel | entfällt | Selbst gezählt: kein Escape-Zeichen in den Ausgaben, es gelten die Farben des Terminals. |
| 6. Texte Deutsch und Englisch | ja | Nach E246 nur Deutsch, Schlüssel in --json englisch. Alle Fehlersätze sind deutsch, auch zu Optionen (REL-19 weg). Ticket 10 schließt den Katalog ausdrücklich aus. Vitest tests/unit/scripts/project-kit*: grün. |
| 7. Status auch als Wort | ja | Selbst ausgeführt: „claimed · Im Bau“, „fehlt“, „nicht lesbar“, „veröffentlicht“, „archiviert“, „unverändert“. |
| 8. Hilfe, Fehlertexte, Exitcodes | ja | Selbst ausgeführt: hilfe, help, --help und -h geben Exit 0, auch hinter einem Befehl. Unbekannter Befehl, Option, Bereich, Stufe und fehlender Wert geben Exit 2 mit deutschem Satz und passendem Aufruf. --json trägt dann `error`. Angezeigte Namen („Im Bau“, „Entwicklung“) taugen als Filter, ein unbekannter Status nennt die vorhandenen. |

### ECS über Katalog, CLI und MCP: frei

An der laufenden App nachgestellt: `minimap ecs` wirkt in jeder Schreibweise gleich, explain und replay gehen durch das Tor, ohne Token oder App kommt ein klarer Grund. ECS-1, 2, 3 und REL-48, 50, 51, 52 sind weg, REL-53 ebenso (Test zum Typenpaket grün), REL-54 auch: main ist enthalten, die Fassung ist 1.6 gegenüber 1.5 auf main. ECS-6 und ECS-7 sind im Howto genannte Grenzen, ECS-7 hat das Folgeticket studio-ecs/67. Nichts im Gebiet hält auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Laufende App unter Linux, eigener Bau dieses Commits: anfragen, erteilen (Ansicht, Sehen, Steuern), lesen, speichern, Konflikt, unveränderter Wert, beenden, widerrufen. `edit` mit JSON-Argument speichert jetzt (Fassung 2, von `inspect` bestätigt). Protokoll: Bild schnitt-befehle/ecs/cli-mit-app.txt |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Laufende App unter Linux: leeres Modell gibt expected null; access-pending, access-revoked, no-caller, revision-changed, invalid-input und app-not-running je mit Wort. record-mismatch und model-full nur über Tests mit Attrappe (ecs-handlers.test.ts, 21 grün). |
| 3. Tastatur und Fokus | entfällt | Am Diff gegen origin/main: im Fenster ändern sich unter Studio nur Dateien der Übergabe von Aufträgen, keine für ecs. Stichprobe in der laufenden App: „Details“ öffnet mit Enter, der Fokus bleibt sichtbar (09-aufrufe-schmal.png). |
| 4. Schmale Breite | ja | Laufende App unter Linux bei 620 px: Serverliste und Zugriff ohne abgeschnittenen Text (09-aufrufe-schmal.png). |
| 5. Hell und dunkel | entfällt | Am Diff: kein Stil und keine Komponente für ecs geändert. Die App ist immer dunkel. |
| 6. Texte Deutsch und Englisch | ja | Programm selbst ausgeführt: „Eingabe ungültig“ und „invalid input“, „Minimap läuft nicht“ und „Minimap is not running“, „Zugriff angefragt“. Die Beschreibungen der Befehle und MCP-Werkzeuge sind nur englisch, wie bei allen Operationen des Katalogs. |
| 7. Status auch als Wort | ja | Laufende App unter Linux: Statusleiste „fragt an“, „liest mit“, „sieht mit“, „steuert“. Im Programm steht der Grund als Wort mit Kennung dahinter. |
| 8. Hilfe, Fehlertexte, Exitcodes | ja | Selbst ausgeführt (ohne-token.txt, cli-mit-app.txt): Hilfe je Befehl mit Feldern, Grenzen und Beispiel. Exitcodes 0, 2, 3, 5, 6 wie dokumentiert. Fehler nennen das Feld, etwa „--gap“. `ecs`, `ecs foo` und `ecs list extra` geben Exit 2. MCP: sechs Werkzeuge ecs_* mit klarer Wirkung, ecs_edit als schreibend markiert, Ablehnungen nennen Feld und Regel. |

### Skill factory samt Leitstand: frei

Befehle, Fehlerfälle, Seite und PDF ausprobiert. FACTORY-9, 15, 21, 22, 23, 25, 26, 33 und 34 selbst nachgestellt: Kein offener Befund und keine offene Frage verschwindet still. 240 Tests des Leitstands sind grün. Zu FACTORY-2, 3 und 17 beschreibt der Skill, wer die Knöpfe liest, was jedes Tempo bedeutet und dass die Ausnahmen von AGENTS.md dein Ja brauchen. Page Widgets ist nur Dokument, als Ideation gekennzeichnet, ohne toten Verweis. Es bleiben zwei neue P2 im Text.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Selbst ausgeführt unter Linux: neu, strang, meilenstein, kurz, frage, paket, fachbereich, befund, kosten, pruefen, zeigen, bauen mit Seite und PDF. Antworten, Tempo und Text gespeichert mit einer nachgebauten Datenbank im Browser; ohne Datenbank nennt die Seite den Satz zum Kopieren. Bilder: Bild schnitt-befehle/factory/ |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Selbst ausgeführt unter Linux: leeres Vorhaben zeigt „Noch keine Angabe“ und „Gerade nirgends“. Beim Speichern steht „Speichert …“, bei Fehlschlag „Hier nicht gespeichert“. Kaputtes JSON, falsche Felder und fehlender Branch nennen Datei, Feld und Erwartung, Exit 1. |
| 3. Tastatur und Fokus | ja | Chromium unter Linux: jeder Link, Knopf und jedes Feld mit Tab erreichbar, 3 px blauer Rahmen. Enter und Leertaste lösen aus, „Anders antworten“ setzt den Fokus ins Feld, Meldungen stehen in role=status. |
| 4. Schmale Breite | ja | Chromium unter Linux: 1200, 390 und 320 px ohne seitliches Rollen der Seite; bei 320 px rollt nur die Tabelle in sich, mit Tastatur erreichbar. |
| 5. Hell und dunkel | ja | Chromium unter Linux: beide Farbschemata bei drei Breiten aufgenommen, je ein Bild angesehen, lesbar. Das PDF ist immer hell. |
| 6. Texte Deutsch und Englisch | entfällt | Am Diff: Der Leitstand liegt unter scripts/ und ist kein Teil der App, darum gilt der Katalog der App nicht. Seine deutschen Texte stehen gesammelt in scripts/leitstand/beschriftung.ts; gelesen, verständlich, das PDF ohne Anrede. |
| 7. Status auch als Wort | ja | Chromium unter Linux: „Läuft“, „Braucht dich“, „Hakt“ und „im Bau“ stehen als Wort, der Balken hat Legende und Tabelle. |
| 8. Hilfe, Fehlertexte, Exitcodes | ja | Selbst ausgeführt: hilfe, --help und ohne Befehl Exit 0, je Befehl --hilfe, falscher Aufruf Exit 2, kaputte Datei oder Angabe Exit 1. `neu` überschreibt nie. Zwei kleine Textfehler siehe P2. |

#### REL-101 · P1 · agent · hält auf · auf main: nein: quality:static ist auf dem Commit rot: zwei verschobene Tests überschreiten die Grenze der Zonen

- **Stelle:** tests/unit/main/ipc/plugins/inbox/agent-lock.real-git.test.ts:16 und :23, tests/unit/main/ipc/plugins/inbox/agent-pause.test.ts:20 und :26; Regel in .fallowrc.jsonc, Eintrag from test-ipc (Zeile 459)
- **Grund:** Ausgeführt auf 263e379c2: `npm run quality:static` endet mit Exit 1, vier Grenzverletzungen (test-ipc nach agents-main und agents-shared). Auf HEAD~1 meldet derselbe Block (fallow dead-code) keine, dort bleibt nur eine Warnung. Der letzte Commit verschob die Tests aus tests/unit/main/app; test-app darf diese Zonen laden, test-ipc nicht. .github/workflows/schnellpruefung.yml:36 ruft den Befehl auf, die CI wird damit rot. Die Blöcke nach dem ersten roten (Zyklen, zweite Konfiguration, Duplikate) liefen nicht.
- **Vorschlag:** Entweder den zwei Tests eine eigene Zone geben, die agents-main und agents-shared laden darf, oder sie so ablegen, dass Probe „Entfernen“ und Grenzen beide bestehen. Danach quality:static ganz laufen lassen.

#### REL-102 · P2 · kit · hält nicht auf · auf main: nicht geprüft: Ein Ticket mit Konfliktmarkern gilt im Kit still als gelesen, mit dem Status der ersten Seite

- **Stelle:** scripts/project-kit/board.ts über die Ticketleser in src/shared/workflow
- **Grund:** Nachgestellt: In einem Ticket stehen zwei Status (ready-for-agent und done) zwischen Konfliktmarkern. `ticket lager/08` nennt ready-for-agent ohne Hinweis auf dieses Ticket. Hält nicht auf: Tickets sind freies Markdown, die Lage besteht nur mitten in einem Merge.
- **Vorschlag:** Zeilen aus sieben <, = oder > am Anfang eines Tickets als Problem nennen, im Kit und auf dem Board gleich.

#### KIT-29 · P2 · kit · hält nicht auf · auf main: nein: Pull Requests aus Azure DevOps: Das Kit sagt „Keine Akten“ und „unbekannte Fassung“

- **Stelle:** scripts/project-kit/pull-requests.ts:131, scripts/project-kit/files.ts:30
- **Grund:** Nachgestellt mit fixtures/pull-requests/fassung-4-azure.md: `prs` sagt „Keine Akten unter .minimap/pull-requests“ und darunter, die Akte habe „eine unbekannte Fassung“, Exit 1. Beides stimmt nicht, die Fassung ist bekannt, nur nicht unterstützt. docs/projekt-kit.md nennt die Grenze nicht. Hält nicht auf: Die Datei wird genannt, der Exitcode stimmt. Unter .scratch fand ich kein Ticket dazu.
- **Vorschlag:** Eigener Grund „ist mit Azure DevOps gekoppelt, das kennt das Kit noch nicht“, dazu ein Satz in docs/projekt-kit.md und ein Ticket.

#### REL-103 · P2 · factory · hält nicht auf · auf main: nein: `leitstand neu` ohne Titel meldet einen verwirrenden Fehler

- **Stelle:** scripts/leitstand/befehle.ts (neu), Meldung aus scripts/leitstand/json.ts
- **Grund:** Ausgeführt: `neu <datei>` ohne --titel endet mit „lauf.json: title: erwartet Text, nicht leer, da steht ein anderer Text“, obwohl gar keiner angegeben war. Die Hilfe sagt nicht, dass der Titel Pflicht ist. Das ist der erste Befehl eines neuen Nutzers; das Howto zeigt ihn richtig.
- **Vorschlag:** „Es fehlt der Titel: --titel "…"“ melden und Pflichtangaben im Aufruf zeigen, etwa `neu <datei> --titel <text>`.

#### REL-104 · P2 · factory · hält nicht auf · auf main: nein: Leitstand: -h gilt als falscher Aufruf, und die Textausgabe sagt „1 Pakete“

- **Stelle:** scripts/leitstand/befehle.ts; scripts/leitstand/beschriftung.ts, TEXT.text.packages
- **Grund:** Ausgeführt: `-h` endet mit Exit 2 und „„-h“ gibt es nicht“, `--help` mit 0. `zeigen` nennt bei einem Paket „1 Pakete“.
- **Vorschlag:** -h wie --help behandeln, Einzahl beachten.

#### ECS-7 · P2 · ecs · hält nicht auf · auf main: nein: Schreibt ein Agent bei offenem Studio, lässt sich der ungespeicherte Entwurf nur noch verwerfen

- **Stelle:** src/renderer/src/components/studio/model/ProductStudio.vue
- **Grund:** In der laufenden App erneut gesehen (12-konflikt.png). Hinnehmbar: Der Nutzer hat „Steuern“ selbst erteilt, der Hinweis nennt die Folge, nichts wird still überschrieben, das Howto nennt die Grenze.
- **Vorschlag:** Wie im Ticket .scratch/studio-ecs/issues/67-entwurf-nach-agentenaenderung.md.

**Nicht geprüft:**

- Windows und macOS, etwa Umlaute in der Konsole, cmd.exe, PowerShell und die Anführungszeichen der Beispiele
- Das gepackte Programm minimap; geprüft ist das Bündel mit Node 24
- Das Programm der App mit ecs als erstem Argument; der Abbruch unter Linux ohne Display ist nur in der Doku gelesen
- MCP über stdio an der laufenden App und das Token einer Session, die Minimap startet; an der App lief alles mit einem Client-Token über HTTP
- Kit mit Node 20, das die Doku als kleinste Fassung nennt, und Ordner ohne Leserechte (die VM läuft als root)
- Der Skill factory mit echten Cloud-Sitzungen und der Leitstand als veröffentlichtes Artefakt; die Datenbank war im Browser nachgebaut
- leitstand zaehlen, antworten und aendern nicht von Hand ausgeführt, nur über die grünen Tests des Leitstands; Laufdateien auf fremden Branches nur für den Fall eines fehlenden Branches
- Von FACTORY-1 bis 32 nicht einzeln nachgestellt: 1, 4 bis 8, 10 bis 14, 16, 18 bis 20, 24 (CRAP mit Coverage) und 27 bis 32
- ECS-4 und ECS-5 (Dokument und Laufzeit) nicht nachgemessen, zu ECS-5 lief nur der vorhandene Lasttest grün
- Von quality:static nur der erste Block, danach bricht das Skript ab; keine Typprüfung, kein quality:change, kein CI-Lauf gelesen
- Vorlesen mit einem Screenreader
- Ob origin/main ein Ticket mit Konfliktmarkern auf dem Board gleich liest

## Prüfer architektur-pakete

Geprüft auf 263e379c2; origin/main b26e44f0d ist ganz enthalten. tueren, terminal, kit, ecs und factory sind aus Sicht der Architektur frei, agent ist nicht frei. Grund ist der letzte Commit des Stands (263e379c2): Er verschiebt zwei Tests des mitgelieferten Agenten nach tests/unit/main/ipc/plugins/inbox, und dadurch ist quality:static rot (Exit 1, vier Grenzverletzungen von test-ipc nach agents-main und agents-shared). Auf dem Commit davor läuft es durch (Exit 0), auf origin/main ebenso ohne Grenzverletzung bis zum letzten Block. quality:static steht im ersten Tor der CI. Dieser Commit kann also kein „Entwurf grün“ bekommen, das trifft den ganzen Schnitt. Die Behebung ist klein.  Sonst trägt die Architektur. Die früher aufhaltenden Befunde sind im Code weg oder durch Tests und Proben widerlegt. Alle 63 Regeltestdateien sind grün (1296 Fälle), kein Regeltest ist abgeschwächt. Die Erlaubnisliste core wächst nur um die sieben Ports, die erweiterungen/63 verlangt, und verliert zwei Einträge (144 gegen 139 auf main). Die Liste der ESLint-Unterdrückungen ist um einen Eintrag kürzer. Offen bleiben kleinere Punkte ohne Halt: veraltete Zahlen in docs/architecture.md, noch nicht eingeordnete Vertragseinträge und ein Test, der unter Last an seine Zeitgrenze stößt.

### Mitgelieferter Agent: nicht frei

Der Aufbau stimmt: ein reines Modul und eine Laufzeit, die nur Ports kennt, mit dem Zusammenbau als einziger Stelle, die beides anschließt. Das Tor wird nicht umgangen, und die Reservierung ist die gemeinsame der App. AGENT-1, 2, 3, 4, 6 und REL-3 und 4 sind am Code nicht mehr zu finden. Der letzte Commit bricht aber die Zonenregel des Pakets, damit ist quality:static auf genau diesem Commit rot.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L1 bis L8 | ja | Am Code gelesen: Das Mini-Brain ruft das Tor als minimap-agent (operationsAt in src/main/app/minimap-agents-parts.ts, L4). Die Session wird über core.ownership reserviert, vor dem Turn und bis zu seinem Ende (thought.ts, L8). Keine Hooks. Der Gedanke läuft noch über AgentTurns statt über den Harness (L6); das nennen docs/architecture.md und Ticket 78 offen. |
| 2. Berührte Anforderungen (A6, A16, A17, A22, A24, A28) | ja | Test mit Attrappe: tests/unit/main/agents, tests/unit/shared/agents und die drei Dateien inbox/agent-* laufen, ein Fall lief nur unter Last in die Zeitgrenze und allein grün. Der Teil für M1 ist gebaut. Harness, Aktivierung und mehrere Agenten liegen in den Tickets 75 bis 78, nicht als erledigt behauptet. |
| 3. Die elf Abweichungen | ja | Am Code gelesen: kein zweiter Schreiber (4), kein neues core-Glied für inbox, 32 wie auf main (6), kein neuer Import des Rahmens (9). Zu (1): minimapAgents.list und .stop haben keine Operation; der Plan nennt sie in zielarchitektur.md:738 als dazugekommen, Ticket 78 löst sie auf. Die geschlossene Liste gibt es noch nicht, darum P2. |
| 4. Schichten und Tor | nein | Ausgeführt: npm run quality:static endet mit Exit 1, vier Grenzverletzungen test-ipc nach agents-main und agents-shared in agent-lock.real-git.test.ts:16,23 und agent-pause.test.ts:20,26. HEAD~1: Exit 0. Mit einer probeweisen Erlaubnis in test-ipc: Exit 0. Der Produktionscode selbst verletzt keine Zone. |
| 5. Ausnahmelisten nicht gewachsen, kein Regeltest abgeschwächt | ja | Ausgeführt: 63 Dateien unter tests/lint grün. Diff gegen origin/main: für den Agenten nur neue, engere Zonen in .fallowrc.jsonc und eine neue ESLint-Regel gegen Uhr und Zufall in src/shared/agents. |
| 6. Keine Doppelwege, auch nicht mit main | ja | Am Code gelesen: Inbox und Agent lesen einen Turn über denselben Leser (src/shared/turn-reader.ts), die frühere Kopie in turn-outcome.ts ist weg. AGENT-4: dispatch-plan.ts und dispatch.ts sperren nur vom Agenten schon beantwortete Nachrichten. |
| 7. docs/architecture.md und ADRs sagen, was gebaut ist | ja | Am Code gelesen: Der Absatz „Minimap-Agenten“ stimmt mit runtime.ts, delivery-follow.ts und agent-chats.ts überein, auch bei Notstopp, halted und dem Token ohne Halt. |

### Sichere Türen: frei

Der Endpunkt bindet beide Adressen oder startet nicht, die Kopplung bleibt hinter ihrem Port, und der Systemprompt für Ollama geht nur noch an die eigene Umgebung. ADR 0054 und docs/architecture.md nennen ::1.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze | ja | Am Code gelesen: src/main/adapters/mcp-http/loopback.ts und die Prüfung in src/main/ipc/routes/ollama.ts, die im Hauptprozess liegt (L4). Keine fremde Konfiguration berührt (L8). |
| 2. Berührte Anforderungen (A11, A23, A28) | ja | Test mit Attrappe: tests/unit/main/adapters/mcp-http, adapters/remote-control, main/remote-control und die Route ollama grün. Ohne Kopplung bleibt es bei Loopback. |
| 3. Die elf Abweichungen | ja | Diff gegen origin/main gelesen: kein neuer Vertragseintrag ohne Einordnung, kein Weg am Tor vorbei, keine neue Einstellung. |
| 4. Schichten und Tor | ja | Ausgeführt: quality:static meldet für dieses Paket nichts, die Ordnergrenzen des Hauptprozesses sind grün. Der Dialog ruft weiter nur api. |
| 5. Ausnahmelisten und Regeltests | ja | Ausgeführt: tests/lint grün. Kein Eintrag für dieses Paket. Die geänderte Erwartung zu [::1] in der Prüfung des Host-Kopfs folgt aus mcp-server/18. |
| 6. Keine Doppelwege | ja | Am Code gelesen: ein Binden für beide Adressen und eine Grenze je Absender (sender-limit.ts). main brachte nichts Zweites. |
| 7. Dokumentation | ja | Am Code gelesen: docs/architecture.md nennt 127.0.0.1 und ::1 samt dem Fall „fremder Prozess hält eine Adresse“. REL-34 (ADR 0054) führt das Review als behoben. |

### Auftrag ins Terminal, Kern abgesichert: frei

Alle Wege nutzen dieselben Muster je Anbieter, auch die Weitergabe von Prüfnotizen (TERMINAL-1). Die Regel zu electron ist strenger als auf main. sessions/94, Kriterium 2 bleibt nach E255 offen und zählt nicht.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze | ja | Am Code gelesen: Der Mensch tippt weiter frei, nur Minimaps eigenes Einfügen ist begrenzt (L7). Prüfung vor jedem Schreiben in deliver-prompt.ts (L8). |
| 2. Berührte Anforderungen (A1, A8, A10, A24) | ja | Test mit Attrappe: tests/unit/main/terminal/deliver* und tests/unit/shared/rename grün. Für den Lauf kern liegt der CI-Schritt in checks.yml, die Dauer steht im Ticket. A1 selbst kommt erst mit M2 und ist nicht als erfüllt geführt. |
| 3. Die elf Abweichungen | ja | Suche nach write am PtyHandle außerhalb von src/main/terminal: Minimap tippt nur über deliver-prompt.ts und die schon vorhandenen Türen. electron außerhalb der Adapter steht genau in den sechs Dateien aus electronExceptions. |
| 4. Schichten und Tor | ja | Ausgeführt: ein-weg-in-die-terminals.test.ts und grenzen.test.ts grün. Die Muster liegen als Daten in src/shared/rename. |
| 5. Ausnahmelisten und Regeltests | ja | Gezählt: core-glieder-erlaubt.ts hat 144 statt 139 Einträge, das sind sieben Ports der Interaktionen (Kriterium von erweiterungen/63) und minus zwei bei git. Unterdrückungen: höchstens 5 in 4 Dateien statt 7 in 6. Der Test zu core prüft jetzt zusätzlich fields zur Laufzeit. |
| 6. Keine Doppelwege | ja | Am Code gelesen: pastePrompt, das Ziel im Studio, Workflows und Remote Control fragen alle promptReaderOf. Die feste Wahl von Claude in deliver-prompt.ts ist weg. |
| 7. Dokumentation | ja | Am Code gelesen: Punkt „Eingabe eines Anbieters im Terminal“, Tabellenzeile zu electron und das Rezept docs/howto/eingabe-eines-anbieters.md stimmen mit dem Code überein. |

### Projekt ohne Minimap abfragen: frei

Das Kit besteht aus denselben Lesefunktionen wie die App, also gibt es keinen zweiten Parser. Die früher aufhaltenden Fälle mit kaputten Dateien antworten jetzt sofort und benennen die Datei.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze | ja | Am Code gelesen: nur lesend, ohne Kern, ohne Eingriff in fremde Konfiguration (L8, ADR 0055). |
| 2. Anforderung A13 | ja | Ausgeführt mit eigenen kaputten Dateien (Konfliktmarker, tief verschachteltes YAML, 40000-mal „<a “, 50000 offene Links, riesiger Bereich): stand, umgebung, prs, blocker, workflows, agenten und spur brauchen je 75 bis 126 ms. Kaputte Akten, ENVIRONMENT.md und Workflow stehen unter „Nicht lesbar“ mit Exit 1, kein Absturz. Das Schreiben ins Projekt folgt mit geteilte-domaene/11 und ist so benannt. |
| 3. Die elf Abweichungen | ja | Diff gelesen: Die geänderte Erwartung bei kaputten Einstellungen in einem Workflow (unsupported statt xml) ist genauer, nicht schwächer, und im Baubericht genannt. |
| 4. Schichten | ja | Ausgeführt: quality:static ohne Befund für das Kit. Die Leser liegen rein in src/shared, das Schema der Akte steht nicht mehr in src/main/pull-requests/records.ts. |
| 5. Ausnahmelisten und Regeltests | ja | Ausgeführt: tests/lint grün. Neu in .fallowrc.jsonc ist nur der Einstieg scripts/package/project-kit-entry.ts. |
| 6. Keine Doppelwege, auch nicht mit main | ja | Am Code gelesen: Akten, Profile, Umgebung und Notizen lesen über src/shared/yaml-head.ts, auch die Fassung mit Azure DevOps aus #336. Eigene Leser haben nur noch scripts/lib/pr-record.mjs, src/shared/releases und src/main/azure-devops/backlog-file.ts; alle drei kommen aus main. |
| 7. Dokumentation | ja | Am Code gelesen: ADR 0055, docs/projekt-kit.md und beide Stellen in docs/architecture.md nennen den Stand „im Bau“ und das Kopieren von Hand. |

### ECS über Katalog, CLI und MCP: frei

Alle sechs Befehle sind Operationen des Katalogs und gehen durch das Tor. Der frühere Weg daran vorbei ist aus beiden Programmen entfernt, die Brüche sind dokumentiert.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L2 bis L4 | ja | Am Code gelesen: ecsCli und der Sonderweg in minimap-cli.ts sind weg, src/main/index.ts ruft für ecs dasselbe Programm (ECS-1). |
| 2. Berührte Anforderungen (A2 bis A5, A11) | ja | Test mit Attrappe: tests/unit/main/agent-api/ecs grün. Am Code: edit verlangt control und write, inspect see, die übrigen view; jede zielt auf die Umgebung des Aufrufers und braucht kein Fenster. |
| 3. Die elf Abweichungen | ja | Am Code gelesen: keine schreibende Operation unter einer niedrigeren Stufe als control (3), kein neues core-Glied für design-studio, 17 wie auf main (6). Aktivieren kann keine Operation. |
| 4. Schichten und Tor | ja | Am Code gelesen: Die Handler erreichen das Studio nur über den Port EcsModel als Beitrag. quality:static meldet dazu nichts. |
| 5. Ausnahmelisten und Regeltests | ja | Ausgeführt: tests/lint grün, darunter typenpaket.test.ts (früher REL-53 rot). |
| 6. Keine Doppelwege, auch nicht mit main | ja | Am Code gelesen: Katalog und Studio-Server teilen Schemas und Auswerter. Das Werkzeug am Studio heißt jetzt ecs_draft (REL-52). createEcsModel nutzt dieselbe Datei und Prüfung wie das Studio. Fassung 1.6 liegt über der 1.5 von main (REL-48). |
| 7. Dokumentation | ja | Am Code gelesen: docs/architecture.md, docs/howto/ecs-cli-mcp.md und der Eintrag in docs/breaking-changes.md decken Stufen, Ausgabe, Exitcodes und umbenannte Gründe (ECS-2 bis 4). |

### Skill factory samt Leitstand: frei

Skill und Leitstand sind Entwicklungswerkzeug außerhalb der App. Sie berühren weder Schichten noch Tor, und das Glossar sagt das so. Page Widgets ist nur ein Dokument auf der Stufe Idee.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze | entfällt | Kein Teil der App; GLOSSARY.md grenzt es so ab. |
| 2. Anforderungen des Plans | entfällt | Kein Ticket des Umbaus, der Skill gehört auf Wunsch des Nutzers dazu. |
| 3. Die elf Abweichungen | ja | Diff gelesen: nichts unter src/. Page Widgets nennt ausdrücklich, dass vor dem ganzen Umbau nichts gebaut wird und kein Ticket daran hängt. |
| 4. Schichten | ja | Importe durchsucht: scripts/leitstand nutzt nur reine Module aus src/shared (Board, Marken, Geheimnisse ausblenden), src importiert nichts zurück. |
| 5. Ausnahmelisten und Regeltests | ja | Ausgeführt: tests/unit/scripts/leitstand und tests/lint grün, quality:static ohne Befund dazu. |
| 6. Keine Doppelwege | ja | Am Code gelesen: Tickets und Blocker zählt der Leitstand mit dem Board-Modell der App. implement-large-pr ist durch factory abgelöst. |
| 7. Dokumentation | ja | Gelesen: docs/howto/leitstand.md, docs/wertstrom.md samt Unterseiten, AGENTS.md und GLOSSARY.md nennen Skill und Befehl. |

#### REL-105 · P1 · agent · hält auf · auf main: nein: quality:static ist auf dem Schnitt rot: Zwei verschobene Tests verletzen die Zonen der Minimap-Agenten

- **Stelle:** tests/unit/main/ipc/plugins/inbox/agent-lock.real-git.test.ts:16 und :23, tests/unit/main/ipc/plugins/inbox/agent-pause.test.ts:20 und :26; .fallowrc.jsonc:459 (Zone test-ipc)
- **Grund:** Commit 263e379c2, die Spitze des Schnitts, verschiebt die Tests aus tests/unit/main/app nach tests/unit/main/ipc. Die Zone test-ipc darf agents-main und agents-shared nicht importieren, test-app durfte es. Ausgeführt: npm run quality:static endet mit Exit 1 und vier „Boundary violations“, im Worktree und in einer frischen Kopie des Commits. HEAD~1 endet mit Exit 0, origin/main zeigt keine Grenzverletzung. schnellpruefung.yml ruft quality:static im ersten Tor auf, alle übrigen Jobs hängen daran. Dieser Commit bekommt darum weder „Entwurf grün“ noch „CI grün“, und ein grüner Lauf auf 052729db9 oder davor belegt ihn nicht.
- **Vorschlag:** In .fallowrc.jsonc der Zone test-ipc agents-main und agents-shared erlauben, wie test-app sie schon hat; mit genau dieser Änderung lief quality:static in einer Kopie mit Exit 0 durch. Enger wäre eine eigene Testzone nur für tests/unit/main/ipc/plugins/inbox/agent-*. Danach die Probe „Entfernen“ für inbox und den CI-Lauf auf dem neuen Commit wiederholen.

#### AGENT-10 · P2 · agent · hält nicht auf · auf main: nein: Der Bereich minimapAgents im Fenstervertrag ist in diesem Stand noch nicht eingeordnet

- **Stelle:** src/shared/contract/minimap-agents.ts; .scratch/architecture/specs/zielarchitektur.md:738
- **Grund:** list und stop sind fachlich und haben keine Operation im Katalog (Abweichung 1, A2). Der Plan nennt sie nur als dazugekommen; die Tabellen unter research/einordnung/ kennen sie hier nicht. Laut Review liegt die Einordnung fertig auf dem Zweig für M2. Hält nicht auf: Die geschlossene Liste mit Test gibt es noch nicht, und der Nutzer merkt nichts davon.
- **Vorschlag:** Die drei geprüften Dokumente mit M2 übernehmen, wie geplant.

#### REL-106 · P2 · stand · hält nicht auf · auf main: ja, gleich: docs/architecture.md nennt nach #336 veraltete Zahlen

- **Stelle:** docs/architecture.md:189 und :192
- **Grund:** Dort stehen 133 Freigaben auf core, die Liste hat 144 (selbst gezählt; #336 brachte unter anderem neun für azure-devops). Bei „Domäne kennt den Vertrag nicht“ stehen 81 Dateien, der dort genannte Befehl liefert 83. Auf main ist die Zeile ebenso veraltet: 120 genannt, 139 gezählt. Auch der Baubericht nennt noch 133.
- **Vorschlag:** 144 und 83 eintragen oder die Zahl durch den Verweis auf core-glieder-erlaubt.ts ersetzen.

#### REL-107 · P2 · stand · hält nicht auf · auf main: nicht geprüft: Die Einträge aus #284 und #336 sind im Schnitt noch nicht eingeordnet

- **Stelle:** .scratch/architecture/specs/zielarchitektur.md (endet bei E277); tests/lint/core-glieder-erlaubt.ts, Eintrag azure-devops
- **Grund:** main brachte Releases und Azure DevOps mit neuen Vertragseinträgen und neun core-Gliedern. Der Bauauftrag verlangt beim Abgleich eine Einordnung. Sie ist geprüft (E278 bis E288), liegt aber nur auf dem Zweig für M2. Ohne Wirkung auf die App, die Einträge selbst kommen aus main.
- **Vorschlag:** Im Baubericht zum Schnitt nennen, dass die Einordnung erst mit M2 kommt.

#### AGENT-23 · P2 · agent · hält nicht auf · auf main: nein: Ein Test zum Journal des Agenten stößt unter Last an seine Zeitgrenze

- **Stelle:** tests/unit/main/agents/journal.test.ts:56, „Größe des Journals“, Fall 0
- **Grund:** In meinem Lauf mit zwei Workern auf der belasteten Maschine rot (Test timed out in 5000ms), allein danach grün (24 von 24). Auf einem langsamen Rechner der CI kann das den Lauf rot machen; an der App liegt es nicht.
- **Vorschlag:** Dem Block eine Zeitgrenze von 20 s geben, wie im Review schon vorgeschlagen.

**Nicht geprüft:**

- CI-Lauf auf 263e379c2; nach dem Befund zu quality:static kann er in diesem Zustand nicht grün werden
- Laufende App, E2E, echter Lauf mit angemeldetem Claude, Codex oder Ollama
- Typprüfung (vue-tsc, tsc), ganzes ESLint, Komplexität und CRAP mit gemessener Abdeckung, Build mit Budget
- Probe „Entfernen“ für inbox und interactions auf diesem Commit; dass sie der Anlass des letzten Commits war, sagt nur dessen Beschreibung
- Lauf kern (npm run test:kern) nicht selbst gestartet; die Dauer habe ich nur in Ticket und Baubericht gelesen
- Echte Bindung an ::1: Diese VM hat kein IPv6; Windows und macOS
- Drei Aufnahmen je Bildschirm von Codex und Gemini (sessions/94, Kriterium 2, nach E255 offen)
- AGENT-1 und AGENT-3 mit eigenen Dauerläufen nachgestellt; geprüft sind Code und vorhandene Tests
- Inhalt der aus main geholten Pull Requests (#79, #284, #333, #336, #351, #378) für sich; geprüft ist nur ihr Zusammenspiel mit den Paketen
- Oberfläche des Leitstands und das PDF im Browser

## Prüfer architektur-stand

Nicht frei. Der letzte Commit 263e379c2 verschiebt drei Testdateien in einen Ordner, der die Agenten-Module nicht importieren darf. Dadurch ist npm run quality:static rot, und auch die CI ist für genau diesen Commit rot (Lauf 51826184512); Unit-Tests, Build und E2E wurden dort übersprungen. Zwei weitere Punkte halten auf und kosten nur Text: Der Baubericht nennt die 11 core-Glieder und neuen Fenstereinträge aus #284 und #336 nicht, und die acht Tickets zu den Fehlern aus main fehlen im Stand, obwohl die Ausnahme E279 an ihnen hängt. Der Rest des Schnitts ist in Ordnung: main ist enthalten und nach den gelesenen Konfliktdateien richtig zusammengeführt, keine Regel ist gelockert, kein Test abgeschwächt, die Nummern sind sauber, und der Stand ist der Zielarchitektur etwas näher als main. Die acht Fehler stecken auch in main und sind hier nicht schlimmer; sieben habe ich dort ausgeführt, einen am Code gelesen. Nötig sind die Korrektur der Grenzen, der Nachtrag im Bericht, der Merge der Tickets und danach ein grüner Lauf auf dem neuen Commit.

### Der Schnitt als Ganzes: nicht frei

Der letzte Commit 263e379c2 verschiebt drei Testdateien in einen Ordner, aus dem sie die Agenten-Module nicht importieren dürfen. npm run quality:static endet darum mit Exit 1 (4 Grenzverletzungen). Die CI ist für genau diesen Commit rot: Schnellprüfung failure, Entwurf grün failure, Lauf 51826184512. Alle Jobs mit Unit-Tests, Build und E2E wurden übersprungen; für diesen Commit fehlt damit jeder Beleg aus der CI. Der letzte grüne Lauf, den ich fand (d26c234ad), kennt weder #336 noch das letzte Agenten-Paket. Dazu fehlen im Baubericht 11 core-Glieder und die neuen Einträge im Fenstervertrag, die main mit #284 und #336 brachte, und die acht Tickets zu den Fehlern aus main liegen nur auf einem Fork-Branch, obwohl E279 sie zur Bedingung macht. Die Handauflösungen der Abgleiche sind in den gelesenen Dateien richtig, keine Regel wurde gelockert, kein Test abgeschwächt. Die drei aufhaltenden Punkte sind klein; danach braucht es einen neuen Commit mit grünem Lauf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L1 bis L8 | ja | Am Code gelesen, Regeltests ausgeführt: ecs.* und autopilots.* stehen als Operationen im Katalog (L2, L4), kein Schreiben ins Terminal außerhalb von src/main/terminal (ein-weg-in-die-terminals, 13 Fälle grün, L7 und L8), kein neuer Import von electron im Hauptprozess (dieselben sechs Dateien wie origin/main, L1). Ein Kern ohne Fenster mit Tür kommt erst mit M2 und wird nicht behauptet. |
| 2. Berührte Anforderungen | ja | A3 und A5: Test mit Attrappe, face-parity und tests/unit/shared/agent-api grün. A11: autopilots.list verlangt see (E259), am Diff gelesen. A13: Kit-Tests grün. A10: Liste der Sonderrechte nachgezählt. A2 ist erst an M4 fällig; minimap-agents.list und .stop haben noch keine Operation (Befund AGENT-10, P2). |
| 3. Die elf Abweichungen | nein | Am Code gelesen. Abweichungen 2 bis 11: kein Verstoß durch den Abgleich gefunden. Abweichung 1: minimap-agents.list und .stop ohne Operation und ohne Zeile in einer Einordnung (P2, bekannt). Abweichungen 1 und 6 über main: Die mit #284 und #336 gekommenen Einträge und core-Glieder nennt der Bericht nicht, obwohl der Bauauftrag unter „main bewegt sich“ das verlangt. |
| 4. Schichten und Tor | nein | Ausgeführt am Commit: npm run quality:static Exit 1, 4 Grenzverletzungen test-ipc nach agents-main und agents-shared. Derselbe Lauf auf einer Kopie von origin/main b26e44f0d meldet keinen Befund. Zyklen, Ordner des Hauptprozesses und Duplikate einzeln: Exit 0. In der CI bestätigt: Schnellprüfung failure. |
| 5. Ausnahmelisten nicht gewachsen, kein Regeltest abgeschwächt | ja | Gezählt gegen origin/main: core-glieder 139 zu 144, das sind 7 bisher unsichtbare Ports der Interaktionen (verlangt von erweiterungen/63) minus 2 von git. eslint-suppressions 5 zu 4 Dateien. electronExceptions ist neu, nennt aber dieselben sechs Dateien wie main und ersetzt die Freigabe für den ganzen Ordner src/main/app: strenger. .fallowrc bekommt nur Zonen für das neue Agenten-Modul. plugin-removal.json unverändert. Alle geänderten expect-Zeilen einzeln angesehen: umbenannt, verschoben, Fassung 1.5 zu 1.6 oder entschieden, keine schwächer. 17 Regeltestdateien, 365 Fälle grün. |
| 6. Keine Doppelwege, auch nicht mit main | ja | Am Merge gelesen: Der Leser der Akten steht nach #336 nur noch in src/shared/pull-request-record.ts, records.ts schreibt nur; bucketMark aus #284 und MARK_ON des Umbaus sind beide erhalten. Der zweite Leser in scripts/lib/pr-record.mjs besteht schon auf main. ecs_draft am Studio und ecs_edit an Minimap heißen verschieden, ein Test hält das fest. |
| 7. docs/architecture.md und ADRs sagen, was gebaut ist | nein | Nachgezählt: docs/architecture.md nennt 133 Freigaben auf core, es sind 144; 81 Dateien in Gegenrichtung, der dort genannte Befehl ergibt 83. ADR 0054, 0055, 0056 und 0059 sind neu und nicht doppelt vergeben, adr-nummern grün. ADR 0059 und die Tabelle „Weg dorthin“ sagen richtig, dass der Kern mit API noch nicht gebaut ist. |
| a) Regeltests und Listen gegen main | ja | Siehe Punkt 5; keine neuen skip, todo oder only in geänderten Tests, keine neue Unterdrückung in src oder scripts außer einer begründeten zu Steuerzeichen und einem Text im erzeugten Kit. |
| b) Merges von main vollständig | ja | git show --remerge-diff --stat an allen fünf Abgleichen; #336 außer Tests und Bündel sowie #284 am Text gelesen; #333, #378, #351 und #79 nur über die Dateiliste und die Reviews. Nichts verloren gefunden. Test mit Attrappe: Akten, Azure und Kit grün. |
| c) Fortlaufende Nummern | ja | AGENT_API_VERSION 1.6 über 1.5 auf main; die 27 doppelten Ticketnummern und 13 doppelten ADR-Nummern sind genau dieselben wie auf origin/main; keine E-Nummer doppelt. |
| e) Als „schon auf main“ geführte Fehler | nein | Fehler nachgewiesen: 27, 28, 29, azure-devops/20, 82, 17 und 41 auf b26e44f0d ausgeführt, agent-inbox/66 am Code gelesen; der Umbau verschlimmert keinen. Nicht erfüllt ist die Bedingung aus E279: Keines der acht Tickets liegt im Stand, der Baubericht nennt sie nicht. |
| f) Keine Laufdatei, Links, Kosten, Namen, Geheimnisse | nein | Gesucht im ganzen Unterschied zu origin/main: keine Laufdatei, keine echten Sitzungslinks, keine Kosten, keine Geheimnisse. Vier neue Dateien tragen aber Pfade mit dem vollen Namen des Nutzers; sie sind auf dem Branch von #369 schon öffentlich (P2). |
| g) Zusammenspiel mit dem App-Rahmen | ja | git merge-tree mit fork/pr-357/stand dc9ed45f5: vier Konflikte. Drei sind Dokumente, der vierte (stores/view.ts) entsteht auch mit main allein. Keine neue doppelte Ticketnummer, ADR 0060 frei. |
| h) Näher an der Zielarchitektur als main | ja | Tabelle „Ziel“: Board ohne Minimap lesen ist erreicht (main: nein). core-Sonderrechte wirklich 2 weniger, gezählt 144 statt 139, weil 7 verdeckte jetzt sichtbar sind; Ziel 0. Operationen des Kerns 19 statt 13. Unverändert offen: Folge ohne Fenster, 0 von 15 Bereichen im Katalog, 0 Einstellungen über die CLI, kein Harness. |
| i) npm run quality:static | nein | Einmal ganz gelaufen: Exit 1. Als Probe in einer Kopie mit zwei Zeilen Freigabe für test-ipc: Exit 0. |
| Korrekturen CALM-1, STUDIO-1, workflows/78, erweiterungen/96, agenten-zugriff/31 | ja | Test mit Attrappe: use-window-key, agent-steering.hands, StudioHandoffStrip und propose-an-autopilot grün; Diffs am Code gelesen. erweiterungen/96 und agenten-zugriff/31 sind nur Dokumente. Die Haken von agenten-zugriff/31 sind noch nicht gesetzt. |
| Damals aufhaltende Befunde zum Schnitt | nein | Weg: REL-9 (typenpaket grün), REL-10 und REL-53 (main ganz enthalten), REL-48 (Fassung 1.6), REL-14 (Baubericht je Paket). STATIK-1 hatte einen grünen Stand, quality:static ist mit 263e379c2 aber wieder rot. |

#### REL-108 · P1 · stand · hält auf · auf main: nein: quality:static und die CI sind auf dem Commit des Schnitts rot

- **Stelle:** tests/unit/main/ipc/plugins/inbox/agent-lock.real-git.test.ts:16 und 23, tests/unit/main/ipc/plugins/inbox/agent-pause.test.ts:20 und 26; .fallowrc.jsonc:459 (Zone test-ipc)
- **Grund:** 263e379c2 verschob die Tests aus tests/unit/main/app. Dort durften sie src/main/agents und src/shared/agents importieren, in test-ipc nicht. fallow meldet 4 Grenzverletzungen, npm run quality:static endet mit Exit 1. Auf einer Kopie von origin/main b26e44f0d meldet fallow dead-code keinen Befund. In der CI des Prüfstands sind für diesen Commit „Schnellprüfung“ und „Entwurf grün“ failure (Lauf 51826184512), alle Test-, Build- und E2E-Jobs übersprungen. Damit fehlt der Pflichtbeleg; auch check:push -- --voll beim Übertrag fiele durch.
- **Vorschlag:** Der Zone test-ipc agents-main und agents-shared erlauben, wie es test-app schon hat; in einer Kopie erprobt, danach Exit 0. Enger wäre eine eigene Testzone nur für diese Dateien. Die Regeln für den Produktcode bleiben unverändert. Danach neuer Commit, Probe „Entfernen“ für inbox und grüner Lauf.

#### REL-109 · P1 · stand · hält auf · auf main: nein: Neue core-Glieder und Fenstereinträge aus #284 und #336 sind nicht nachgeführt

- **Stelle:** .scratch/architecture/specs/baubericht.md (Abschnitt M1), .scratch/architecture/specs/zielarchitektur.md:966, tests/lint/core-glieder-erlaubt.ts
- **Grund:** Der Bauauftrag verlangt unter „main bewegt sich“: Bringt main ein core-Glied oder einen Fenstereintrag ohne Operation, führt der Abgleich ihn nach oder parkt ihn, und der Bericht nennt ihn. Bei #79 war genau das ein P1 (ABGLEICH79-1 und 2). Seit dem Abgleich mit #79 kamen 11 Glieder dazu (9 für azure-devops, scopes und capabilities) und im Vertrag azure-devops.*, releases.create, preview, preview-create, save sowie pull-requests.sync, cancel, fetch-commits. Der Baubericht nennt keins davon, im Plan steht zu #336 „Keine Änderung“. Gegen den Bericht und die Tickets gesucht.
- **Vorschlag:** Im Baubericht wie bei #79 je einen Absatz zu #284 und #336, mit Ziel oder als geparkt mit Zuständigem. Die Einordnung liegt schon auf fork/pr-369/einordnung-284 und einordnung-336; für M1 genügt der Verweis.

#### AKTE-1, AKTE-2, KIT-27, AZURE-1, QUIZ-1, KIT-15, KIT-23, KIT-24 · P2 · stand · hält auf · auf main: nein: Die acht Tickets zu den Fehlern aus main fehlen im Stand

- **Stelle:** fork/pr-369/fehler-aus-main e264dca2a: native-pull-requests/27 bis 29, azure-devops/20, agent-driven-interactions/82, reliability/17, design-studio/41, agent-inbox/66
- **Grund:** Nach E279 hält ein Fehler aus main nur dann nicht auf, wenn er ein Ticket hat und offen genannt wird. Drei der acht sind P0 (Datenverlust). Kein Ticket liegt im Commit, auch nicht in stand-m2, und der Baubericht nennt keinen der Fehler; im Hauptprojekt fände sie niemand. Als P2 hält das auf, weil die Ausnahme des Nutzers an dieser Bedingung hängt.
- **Vorschlag:** fork/pr-369/fehler-aus-main mergen (nur acht Dokumente) und die acht mit Stufe im Baubericht und in der Beschreibung von #369 nennen.

#### AKTE-1, native-pull-requests/27 · P0 · stand · hält nicht auf · auf main: ja, gleich: Skript für PR-Akten verliert local_merged_at und unbekannte Felder

- **Stelle:** scripts/lib/pr-record.mjs, updateMeta
- **Grund:** Auf origin/main und auf dem Stand ausgeführt: Nach --set --stage fehlen local_merged_at und ein eigenes Feld, beide Male gleich. Der Umbau ändert in der Datei nur einen Funktionsnamen.
- **Vorschlag:** Nach Ticket 27 beheben.

#### AKTE-2, native-pull-requests/28 · P0 · stand · hält nicht auf · auf main: ja, gleich: Skript stuft Akten der Fassung 4 in anderer Schreibweise zurück

- **Stelle:** scripts/lib/pr-record.mjs, newerVersion
- **Grund:** Auf beiden Ständen ausgeführt: Eine Akte mit "schema_version": 4 heißt nach --migrate anders, trägt Fassung 3 und hat keinen Block azure_devops mehr.
- **Vorschlag:** Nach Ticket 28 beheben.

#### KIT-27, native-pull-requests/29 · P0 · stand · hält nicht auf · auf main: ja, gleich: Speichern einer Akte mit fehlerhaftem YAML verliert Felder

- **Stelle:** src/main/pull-requests/files.ts, persist
- **Grund:** Lesen und Schreiben auf beiden Ständen ausgeführt: Die Felder hinter dem Fehler fehlen danach auf main und im Umbau. Der Umbau erkennt den Fehler schon (faultyYaml), wertet ihn beim Schreiben aber nicht aus.
- **Vorschlag:** Nach Ticket 29 beheben.

#### AZURE-1, KIT-15, KIT-23, KIT-24; azure-devops/20, reliability/17, design-studio/41, agent-inbox/66 · P1 · stand · hält nicht auf · auf main: ja, gleich: Präparierte Dateien halten den Hauptprozess an

- **Stelle:** src/main/azure-devops/backlog-file.ts, src/main/studio/design-system-text.ts, src/shared/environment-file/edit.ts, src/main/studio/note-file.ts, src/main/agent-inbox/thread-writer.ts
- **Grund:** backlog-file.ts ist unverändert (100 Ebenen: 0,36 s und 0,38 s). DESIGN.md, ENVIRONMENT.md und Rückmeldungen auf beiden Ständen gemessen: dieselbe Größenordnung (5 bis 8 s bei 19 MB Ausgabe). Die Beispieldateien aus den Tickets lehnt der Umbau sofort ab, andere Formen kosten weiter gleich viel. Bei Rückmeldungen dauert es je Form etwas länger (5,2 s zu 7,6 s, ein Lauf), dafür schreibt der Umbau die unlesbare Datei nicht mehr. thread-writer.ts nur am Code gelesen: gleiches Schreiben, strengeres Lesen.
- **Vorschlag:** Nach den vier Tickets gemeinsam beheben.

#### QUIZ-1, agent-driven-interactions/82 · P1 · stand · hält nicht auf · auf main: ja, gleich: Quiz verliert Antworten zu Kennungen wie constructor

- **Stelle:** src/shared/interactions/quiz-run.ts:42 bis 51
- **Grund:** Auf beiden Ständen ausgeführt: Aus zwei Antworten bleibt nur b. quiz-run.ts und quiz-attempt.ts sind gegenüber main unverändert.
- **Vorschlag:** Nach Ticket 82 beheben.

#### REL-110 · P2 · stand · hält nicht auf · auf main: nein: Zahlen in docs/architecture.md sind nach #284 und #336 veraltet

- **Stelle:** docs/architecture.md, Tabelle „Weg dorthin“, Zeilen „Domäne kennt den Vertrag nicht“ und „API v1 trägt auch die Kern-Erweiterungen“
- **Grund:** Dort stehen 133 Freigaben und 81 Dateien. Nachgezählt sind es 144 und 83. Auch stand-m2 und einordnung-336 nennen noch 133.
- **Vorschlag:** Mit dem Nachtrag im Baubericht berichtigen, auch die 131 in der Tabelle „Ziel“ des Plans.

#### REL-111 · P2 · stand · hält nicht auf · auf main: ja, gleich: Voller Name des Nutzers in Pfaden neuer Dateien

- **Stelle:** .scratch/architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md, o-dritte-pruefung-host-dienste.md, p-nachpruefung-host-dienste.md, q-nachpruefung-http-remote-control.md
- **Grund:** Sechs Pfade der Form C:\\Users\\<Vorname Nachname>\\AppData in vier gegenüber main neuen Dateien. Hält nicht auf: Die Dateien liegen seit 6fa31f61b auf dem öffentlichen Branch von #369, und main enthält solche Pfade in anderen Dateien schon.
- **Vorschlag:** Die Pfade auf „Scratchpad der Sitzung“ kürzen.

#### uebertrag-369.md, „In der Historie sichtbar“ · P2 · stand · hält nicht auf · auf main: nein: Laufdatei mit Sitzungslinks und Kosten steht in alten Commits

- **Stelle:** .scratch/architecture/factory/lauf.json in 2c001753d bis 6e0c2ec4f, entfernt mit c3b836332
- **Grund:** Der Stand selbst ist sauber. Beim Übertrag mit Geschichte werden aber fünf Links auf Sitzungen, der Link auf den Leitstand und ein Kostenbetrag öffentlich lesbar. Die Anleitung zeigt es dem Nutzer vor dem Push.
- **Vorschlag:** Vor dem Push ausdrücklich bestätigen lassen.
- **Frage an den Nutzer:** Dürfen die alten Commits mit Sitzungslinks und Kostenbetrag ins öffentliche Hauptprojekt?

#### AGENT-10 · P2 · stand · hält nicht auf · auf main: nein: minimap-agents.list und .stop ohne Operation und ohne Einordnung

- **Stelle:** src/shared/contract/minimap-agents.ts:106 bis 111
- **Grund:** Die einzigen neuen Einträge im Fenstervertrag, die der Umbau selbst bringt. Der Plan nennt sie nur als „nicht in der Summe enthalten“. A2 ist erst an M4 zu belegen, heute bricht nichts.
- **Vorschlag:** Je eine Zeile in der Einordnung mit dem Ticket, das sie in den Katalog hebt.

#### REL-112 · P2 · stand · hält nicht auf · auf main: nein: fallow warnt über ein ungenutztes Glied des Stores agent-steering

- **Stelle:** src/renderer/src/stores/agent-steering.ts:163 (follow)
- **Grund:** Seit CALM-1 ruft die Testhilfe follow nur noch über useFollowers auf, und fallow sieht keinen Nutzer mehr. In der App wird es über use-environment-followers genutzt; nur eine Warnung, kein roter Lauf.
- **Vorschlag:** In einem Test direkt aufrufen oder die Warnung hinnehmen.

**Nicht geprüft:**

- macOS und Windows, Paketbau, Verhalten in der laufenden App: hier nichts gestartet
- Unit-Tests als Ganzes, vue-tsc, Build, E2E und quality:health auf diesem Commit: In der CI übersprungen, lokal nur 17 Regeltestdateien (365 Fälle) und 26 Testdateien (400 Fälle) gelaufen
- Alle übrigen Regeltests unter tests/lint und das ganze ESLint
- Probe „Entfernen“ für inbox und interactions auf dem Commit des Schnitts
- Die Merges von #333, #378, #351 und #79 Zeile für Zeile: nur Dateiliste und die Reviews dazu; ganz gelesen sind #284 und der Quelltext zu #336 ohne Tests und Bündel
- agent-inbox/66 nur am Code gelesen; native-pull-requests/29 über Lesen und Schreiben des Textes, nicht über die Oberfläche; azure-devops/20 nur mit 100 Ebenen gemessen
- Inhalt der anderen Pakete (agent, kit, tueren, terminal, ecs, factory)
- npm run check:push -- --voll und npm run wertstrom:spur
- Ob die Sitzungslinks in alten Commits ohne das Konto des Nutzers aufgehen
- Fälle mit ::1 und alles, was Git ab 2.45 braucht: Diese VM hat kein IPv6 und Git 2.43

# Letzte Nachprüfung: `4576046ce26124dd54c3928e0c73a1d461f89d09`

Unterschied zu `d8695a76f`: Dokumente und QUALITAET-4. Drei neue, nur lesende Prüfer.

## Produkt: Kit frei, Stand frei

Produktsicht auf 4576046ce: Die früher aufhaltende Lücke ist geschlossen. Alle acht Tickets zu Fehlern aus main liegen im Stand, stehen mit P0 oder P1 im Baubericht und sind mit E279 richtig eingeordnet. Der Umbau am Projekt-Kit ändert nichts: 14 Aufrufe, je als Text und mit --json, geben mit alter und neuer Datei dasselbe aus, und 67 Tests sind grün. Es bleiben nur P2 in Dokumenten; vor dem Übertrag sollte die Beschreibung von #369 neue Zahlen und die fehlenden Brüche bekommen.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand richtig ausgecheckt | ja | git rev-parse HEAD = 4576046ce26124dd54c3928e0c73a1d461f89d09, Arbeitsbaum sauber. Der Baum ist gleich dem von 2e7face128, der letzte Merge ändert also nichts. |
| a) Acht Tickets zu Fehlern aus main liegen im Stand und sind verständlich | ja | Ganz gelesen: native-pull-requests/27, 28, 29, azure-devops/20, design-studio/41, agent-inbox/66, agent-driven-interactions/82; reliability/17 in Auszügen. Die sieben ganz gelesenen nennen Wirkung, Ursache, Schritte, Soll und Kriterien. native-pull-requests/27 selbst nachgestellt: Nach --set fehlen local_merged_at und das eigene Feld. |
| a) Baubericht nennt sie mit P0 oder P1 und ordnet „kein P0 oder P1 offen“ ein | ja | baubericht.md, Punkt „Offene Fehler, die schon in main stecken (E279)“: drei P0, fünf P1. Er sagt, dass die Tabelle nur Fehler meint, die der Umbau verursacht oder verschlimmert. |
| a) E279 steht im Plan | ja | zielarchitektur.md, Zeile E279, Quelle Nutzer; gleichlautend im Bauauftrag unter „Wächter der Zielarchitektur“ und Schritt 5. |
| b) Nachträge zu #284 und #336 | ja | c-releases.md, c-azure-devops.md und Nachträge in a-board-workflows.md, a-git.md, e-host-dienste.md, g-projekt-kit.md; Bautickets releases/14 und 15, azure-devops/17 bis 19, geteilte-domaene/18. Der Baubericht nennt beide. |
| c) E278 bis E290: Quelle genannt, ohne Widerspruch | ja | Alle 13 Zeilen nennen den Nutzer, den Namen der Frage und meist den Weg. Gegen E84, E86, E124, E256, E261 bis E274 gelesen, kein Widerspruch. Auslegungen sind als solche benannt (E288 Folgerung, Wiedereinplanen, SSH-Sitzung). E1 bis E290 sind lückenlos und einmalig. |
| c) Nichts Geplantes als gebaut ausgegeben | ja | Plan, ADR 0059 und Architektur beschreiben Geplantes mit seinem Ticket. Eine Ausnahme in einem Ticketkommentar (workflow-board/72), siehe Befund P2. |
| d) Haken und Status ehrlich | ja | Im Unterschied kein neuer Haken und keine geänderte Statuszeile. Plan und Dateien stimmen im Status bei allen 285 Zeilen überein (261, 23, 1). Verschobene Kriterien aus geteilte-domaene/12 und 17 stehen in 18. Das neue letzte Kriterium in 17 nachgestellt: prs, stand, blocker und pr nennen eine Akte der Fassung 4 als unlesbar, Exit 1. |
| Zahlen in Plan und Bauauftrag | ja | Mit Skript gezählt: 285 Tickets, 24 Bereiche, 258 Aufgaben und 3 Fehler baubar. Die Meilensteine 17+40+53+111+40 ergeben 261, Phase 1 57 und Phase 2 204. |
| e) Nichts Privates in den neuen Zeilen | ja | Suche über alle neuen Zeilen nach Sitzungslinks, Pfaden mit Namen, Beträgen, Mailadressen und Namen: kein Treffer. Die Rechnerpfade in den Prüfberichten sind gekürzt. |
| f) Beschreibung von #369 stimmt mit dem Stand | nein | Veraltet sind 271, 20, 248 und E288; ein Ticket in Triage und mehrere Brüche fehlen. „Mit M1 da“, „Von Hand prüfen“ und die Fehlerliste unter „Offen“ stimmen, soweit am Stand prüfbar. Hält nicht auf, siehe Befunde. |
| Umbau am Projekt-Kit ohne Verhaltensänderung | ja | kit.mjs.txt aus 82b638b07 und 4576046ce gegen eine Kopie dieses Projekts: 14 Aufrufe mal zwei Formen, diff leer, gleiche Exit-Codes. project-kit, project-kit-ausgabe und wertstrom-command: 67 Tests grün. |

#### REL-113 · P2 · hält nicht auf · auf main: nein: Beschreibung #369: Zahlen der Tickets und Entscheidungen sind veraltet

- **Stelle:** release-doku/.scratch/architecture/reviews/pr-369-beschreibung.md, Abschnitte „Tickets“ und „Für Reviewer“
- **Grund:** Die Beschreibung sagt 271 Tickets in 20 Bereichen, 248 baubar und E1 bis E288. Im Stand sind es 285 Tickets in 24 Bereichen: 261 ready-for-agent, 23 resolved, eins needs-triage (agenten-zugriff/64), dazu E1 bis E290. Die Angaben 17 gebaute Tickets, A1 bis A28, zwölf Schritte und die ADRs 0054 bis 0056 und 0059 stimmen.
- **Vorschlag:** Beide Stellen auf 285, 24, 261, 23, 1 und E290 ändern. In der Zeile „8 und 9“ Releases (#284) und Azure DevOps (#336) nennen.

#### REL-114 · P2 · hält nicht auf · auf main: nein: Beschreibung #369: Brechende Änderungen sind unvollständig genannt

- **Stelle:** pr-369-beschreibung.md, „Für Reviewer“, Zeile „Brechende Änderungen und neue Dateien“
- **Grund:** Genannt sind nur der mitgelieferte Agent und ::1. docs/breaking-changes.md führt gegenüber main auch: minimap ecs braucht jetzt die laufende App und ein Token und hat neue Exit-Codes, edit speichert jetzt; ecs_edit am Server studio heißt ecs_draft; autopilots.list verlangt „Sehen“; Prüfnotizen gehen nur noch in eine erkannte, leere Eingabe (Gemini fällt weg); der Grund unsupported-session. „Über Kommandozeile und MCP erreichbar“ verschweigt, dass ecs bisher ohne App lief.
- **Vorschlag:** Die fünf Punkte in der Zeile ergänzen und unter „Mit M1 da“ beim Studio „bei laufender App“ dazuschreiben.

#### REL-115 · P2 · hält nicht auf · auf main: nein: Gebaute Tickets von M1 stehen weiter als baubar da, und die Akte sagt „Gebaut ist noch keins“

- **Stelle:** .minimap/pull-requests/pr-feature-zielarchitektur-umbau-36991ce.md, Abschnitt „Tickets“; die 17 Tickets von M1, etwa geteilte-domaene/10
- **Grund:** Alle 17 Tickets tragen ready-for-agent ohne einen Haken. Das ist vorsichtig und verspricht nichts zu viel, denn die Haken folgen laut Bauauftrag erst nach dem grünen Lauf. Im Hauptprojekt sehen sie aber wie unbegonnene Arbeit aus, und die in diesem Unterschied geänderte Zeile der Akte widerspricht Baubericht und Beschreibung.
- **Vorschlag:** Akte beim Übertrag auf „17 gebaut (M1)“ ändern. Unter „Offen“ der Beschreibung sagen, dass Haken und Prüfspalte der 17 Tickets noch folgen und niemand sie neu bauen soll.

#### REL-116 · P2 · hält nicht auf · auf main: nein: workflow-board/72 nennt workflow-board/67 gebaut, im Stand ist es das nicht

- **Stelle:** .scratch/workflow-board/issues/72-board-schreiben-tickets-aendern.md, Kommentar „Einordnung von #284“
- **Grund:** Dort steht „67 ist gebaut und nimmt nur ein vorhandenes Feature“. Die Operationen board.* gibt es in diesem Commit nicht; 67 selbst spricht vom Branch des Tickets, und der Baubericht zählt es nicht zu M1. Das Ticket steht richtig auf ready-for-agent ohne Haken, darum ist der Schaden gering.
- **Vorschlag:** „67 ist auf seinem eigenen Branch gebaut, noch nicht hier“ schreiben.

#### REL-117 · P0 · hält nicht auf · auf main: ja, gleich: Akten-Skript und App verlieren Daten (native-pull-requests/27, 28, 29)

- **Stelle:** scripts/lib/pr-record.mjs (updateMeta, newerVersion); parseRecord und persist für Akten
- **Grund:** 27 hier selbst nachgestellt: --set löscht local_merged_at und unbekannte Felder. 28 und 29 am Ticket und in der früheren Prüfung belegt. Tickets und offene Nennung sind vorhanden, damit greift E279.
- **Vorschlag:** Wie im Ticket beheben, vor M2 einplanen.

#### REL-118 · P1 · hält nicht auf · auf main: ja, gleich: Präparierte Dateien halten Minimap an, Quiz verliert Antworten (azure-devops/20, reliability/17, design-studio/41, agent-inbox/66, agent-driven-interactions/82)

- **Stelle:** src/main/azure-devops/backlog-file.ts, src/main/studio/note-file.ts, src/main/agent-inbox/thread-writer.ts, src/shared/interactions/quiz-run.ts und quiz-attempt.ts
- **Grund:** In den Tickets mit Messwerten beschrieben und auf b26e44f0d nachgestellt; hier nur das Lesen tief verschachtelter Schlüssel kurz nachgemessen (100 Ebenen 0,36 s). Tickets und offene Nennung sind vorhanden, damit greift E279.
- **Vorschlag:** Wie in den Tickets beheben.

#### REL-119 · P2 · hält nicht auf · auf main: nein: Projekt-Kit sagt bei Akten aus Azure DevOps zugleich „Keine Akten“ (KIT-29)

- **Stelle:** node .minimap/kit.mjs prs; docs/projekt-kit.md
- **Grund:** Mit fixtures/pull-requests/fassung-4-azure.md nachgestellt: „Keine Akten unter .minimap/pull-requests“, darunter dieselbe Datei als „unbekannte Fassung“. Nichts geht still verloren, Exit 1. Die Anleitung nennt die Grenze nicht. Mit geteilte-domaene/18 gibt es jetzt das Ticket.
- **Vorschlag:** In docs/projekt-kit.md einen Satz zu Azure DevOps ergänzen; in der Beschreibung auf geteilte-domaene/18 (M4) verweisen.

**Nicht geprüft:**

- macOS und Windows, die laufende App, E2E, voller Testlauf, Typprüfung und quality:static auf diesem Commit
- CI-Lauf auf 4576046ce und die Aussagen der Beschreibung zu GitHub (Label, #344, Erklärseite)
- Die acht Fehler aus main außer native-pull-requests/27 nicht selbst nachgestellt, auch nicht auf main; dort gelten die Angaben der Tickets und der früheren Prüfung
- Erreichbarkeit des zweiten Meilensteins und die Blocker auf Zirkel; die Zahl „109 Tickets warten auf keinen Pull Request“ nicht nachgezählt
- reliability/17 und die Änderungen in dateien, whiteboards, app-whiteboards und einigen sessions-Tickets nur in Auszügen gelesen; Status und Haken dort vollständig verglichen
- Private Angaben in alten Commits der Historie; geprüft sind nur die neuen Zeilen des Unterschieds

## UX: Kit frei, Stand frei

Der Umbau ändert an den Befehlen nichts Sichtbares: 3.494 Aufrufpaare des Kits und 77 Aufrufpaare von wertstrom:spur sind in Ausgabe, Fehlerausgabe und Exitcode Byte für Byte gleich. Nur `version` nennt eine neue Prüfsumme, und die stimmt mit der Datei überein. Außer Dokumenten ändert der Unterschied genau drei Dateien; die Vorlage ist aus dem Quelltext Byte für Byte nachbaubar. Es bleiben zwei P2 zu Texten, keiner hält auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand und Umfang: außer Dokumenten nur drei Dateien geändert | ja | HEAD ist 4576046ce, Arbeitsbaum sauber. git diff d8695a76f 4576046ce: 85 Dateien, davon 82 Markdown; dazu run.ts, wertstrom-command.ts und kit.mjs.txt. package.json, src/, Kataloge, Tests und Fixtures sind unverändert. Der letzte Merge hat denselben Baum (052d8d134) wie sein erster Elternteil. |
| Kit vor und nach dem Umbau gleich | ja | Ausgeführt unter Linux mit Node 24: 3.494 Aufrufpaare, 0 ungleich. Sieben Projekte: Beispiel, leer, kaputte Dateien, Konfliktmarker, Steuerzeichen und Bidi in Titeln, einzelne kaputte Datei, Kopie dieses Repositorys. Alle 13 Befehle je ohne und mit --json, mit --help, -h, unbekannter Option, falscher Zahl der Angaben und fehlendem Optionswert. Exit 0, 1 und 2 kommen vor, jede Ausgabe mit --json ist gültiges JSON. |
| 40 und 80 Spalten | ja | Ausgeführt im Pseudoterminal mit gesetzter Breite für das Beispielprojekt und das Projekt mit kaputten Dateien: gleiche Bytes und Exitcodes in beiden Fassungen. |
| Unterschiede nur bei Fassung und Prüfsumme | ja | Nur `version` (Text und JSON) weicht ab, und nur in der Prüfsumme. Die Fassung bleibt 1. Die neue Summe bbc9cb32… habe ich ab Zeile 2 nachgerechnet, sie stimmt; `version` meldet „Inhalt: unverändert“. |
| Erzeugte Vorlage passt zum Quelltext | ja | bundleProjectKit() in einer Kopie des Standes neu ausgeführt: Byte für Byte gleich packages/project-kit/kit.mjs.txt. |
| wertstrom:spur in beiden Ständen gleich | ja | scripts/dev/wertstrom.mjs in Kopien beider Stände ausgeführt: 77 Aufrufpaare, 0 ungleich. Ohne Schalter, mit --json, --streng, --belegt und Kombinationen, falsche Aufrufe (kein Plan, fehlender Plan, Ordner, --help), dazu kaputte Dateien, Konfliktmarker und zwei echte Pläne. |
| Tests der Befehle | ja | Einzeln gefahren in einer Kopie des Standes: wertstrom-command 10, project-kit-ausgabe 33, project-kit 24 Fälle, alle grün. |
| Früher aufhaltende Dokumentlücke geschlossen (E279) | ja | KIT-27, KIT-15, KIT-23 und KIT-24 haben Tickets: native-pull-requests/29, reliability/17, design-studio/41, agent-inbox/66. baubericht.md nennt alle drei P0 und fünf P1 aus main offen und erklärt, was „kein P0 oder P1 offen“ meint. Die Grenze zu Azure DevOps hat das Ticket geteilte-domaene/18. |

#### REL-120 · P2 · hält nicht auf · auf main: entfällt: Die Akte gibt es auf origin/main nicht. Der Satz stand schon auf d8695a76f; der Unterschied ändert in derselben Zeile nur die Zahlen.: Akte von #369 sagt „Gebaut ist noch keins“, obwohl M1 gebaut ist

- **Stelle:** .minimap/pull-requests/pr-feature-zielarchitektur-umbau-36991ce.md, Zeile 77
- **Grund:** Wer die Akte liest, hält den Pull Request für einen reinen Plan. Der Baubericht nennt dagegen gebaute Pakete für M1. Das verspricht zu wenig, nicht zu viel, und ändert kein Verhalten.
- **Vorschlag:** Den Satz beim Aktualisieren der Beschreibung ersetzen, etwa „Gebaut ist Meilenstein M1; welche Tickets, steht im Baubericht“, und die Stufe prüfen (heute `refinement`).

#### REL-121 · P2 · hält nicht auf · auf main: nein: Das Kit gibt es auf main nicht.: docs/projekt-kit.md nennt nicht, dass das Kit Pull Requests aus Azure DevOps nicht liest

- **Stelle:** docs/projekt-kit.md (kein Treffer für „Azure“)
- **Grund:** Rest von KIT-29. Laut Code und Ticket geteilte-domaene/18 lehnt das Kit eine Akte der Fassung 4 mit „hat eine unbekannte Fassung“ und Exit 1 ab. Es antwortet also nicht falsch, der Nutzer erfährt den Grund aber nur im Ticket. Selbst ausgelöst habe ich den Fall nicht.
- **Vorschlag:** Einen Satz ergänzen: Mit Azure DevOps gekoppelte Pull Requests nennt das Kit unter „Nicht lesbar“, bis geteilte-domaene/18 gebaut ist.

**Nicht geprüft:**

- Windows und macOS; alles lief unter Linux als root
- Kit unter Node 20 und 22; der Vergleich lief nur mit Node 24
- Eine Datei ohne Leserecht: als root nicht auslösbar
- Eine Akte der Fassung 4 (Azure DevOps) im Vergleich beider Kits
- Aufruf über npm selbst: Gestartet wurde das Skript, das package.json nennt, nicht `npm run`
- Fachlicher Inhalt der 82 geänderten Dokumente; gelesen habe ich vor allem Baubericht, Akte, ticketbezogene Stellen und die Änderungen unter docs/
- Volle Testsuite, ESLint, quality:change und der CI-Lauf auf diesem Commit
- Der übrige Schnitt: Dafür gilt das Urteil auf d8695a76f; „stand: frei“ bezieht sich auf mein Gebiet

## Architektur: Kit frei, Stand frei

Architektur: frei für Kit und Stand auf 4576046ce. Der Umbau von run.ts und wertstrom-command.ts ist gleichwertig: Zeile für Zeile gelesen, altes und neues Kit und der Befehl wertstrom:spur mit denselben Aufrufen verglichen, kein Unterschied im Verhalten. Die Dokumente, die den Schnitt aufhielten (acht Tickets, Einordnung von #284 und #336, E278 bis E290, offene Nennung der Fehler aus main), sind da, und die Zahlen 144 und 83 stimmen. Es bleiben vier P2 ohne Schaden für den Nutzer; der wichtigste: Die PR-Akte von #369 sagt noch „Noch kein Code“.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| Stand richtig ausgecheckt | ja | git rev-parse HEAD = 4576046ce26124dd54c3928e0c73a1d461f89d09, origin/main = b26e44f0d, Arbeitsbaum vor und nach der Prüfung sauber. |
| a) Umbau von run.ts gleichwertig | ja | Diff 82b638b07..4576046ce Zeile für Zeile gelesen: Reihenfolge, Exit-Codes 0, 1 und 2, `kit` voran in JSON, err und out unverändert. Altes und neues Kit mit 31 Aufrufen auf einer Kopie des Projekts samt kaputter Akte verglichen: Nur `version` nennt eine andere Prüfsumme, und `stand` nannte den verschiedenen Ordnernamen. Im selben Ordner sind stand, blocker und spur mit --streng und --belegt bytegleich. |
| a) Umbau von wertstrom-command.ts gleichwertig | ja | missesDemand trägt dieselbe Bedingung wie vorher, problems.length bleibt davor. Beide Fassungen gebündelt und mit 40 Aufrufen verglichen (fünf Pläne, alle Kombinationen von --json, --streng, --belegt): kein Unterschied, Exit 0, 1 und 2 kamen vor. Unlesbare Tickets deckte dieser Vergleich nicht ab; dort nur gelesen und wertstrom-command.test.ts grün. |
| a) Schichten und Regeln eingehalten, Kit passt zur Quelle | ja | Neu sind nur Typimporte aus schon genutzten Modulen. tsc -p tsconfig.scripts.json, ESLint und oxlint auf beiden Dateien ohne Fehler; grenzen.test.ts grün. project-kit.test.ts grün (24 Fälle), auch die Ausgabe- und Abfragetests. SHA-256 ab Zeile 2 nachgerechnet: bbc9cb32…, gleich dem Kopf. |
| b) Zahl 144 (Freigaben auf core) | ja | ALLOWED aus tests/lint/core-glieder-erlaubt.ts geladen und summiert: 144, darin azure-devops 9 und pull-requests 15. core-glieder.test.ts grün. |
| b) Zahl 83 (Domäne importiert den Vertrag) | ja | Der Befehl aus docs/architecture.md liefert 83 Dateien, 46 davon außerhalb der vier Ordner für Erweiterungen, wie dort genannt. |
| b) Architektur, ADR und Plan nennen, was gebaut ist | ja | docs/architecture.md nennt das Projekt-Kit „im Bau“ und die aktuellen Zahlen. ADR 0059 folgt bei `minimap token grant` jetzt E270. Der Plan zählt 285 Zeilen (261 baubar, 23 erledigt, 1 Triage, 24 Bereiche), nachgezählt; je Zeile stimmt der Status mit der Ticketdatei überein. Der Baubericht nennt die 17 gebauten Tickets, #284, #336 und die acht Fehler aus main mit Stufe. Ausnahme ist die PR-Akte, siehe Befund. |
| c) Merge 8627f3f87 verliert nichts | ja | remerge-diff: Konflikt nur in docs/architecture.md, zwei Stellen. In der Tabelle gilt die Fassung von main (120 Freigaben, minimap-Server erreicht), im Verlauf bleiben beide Seiten. Im Stand steht je Zeile eine neuere Fassung, die Verlaufszeilen sind alle da. Beide Eltern sind Vorfahren von 2e7face12, der Baum von 4576046ce ist bis auf nichts gleich 2e7face12. |
| d) Neue Tickets ohne doppelte Nummern, auch gegen origin/main | ja | Nummern je Bereich in HEAD, origin/main und der Vereinigung verglichen: Keines der 17 neuen Tickets trifft eine vergebene Nummer. Alte Doppelungen: siehe Befund zu agent-inbox/60 bis 62. Blocker aller 307 Tickets zum Plan geprüft: kein fehlendes Ziel, kein Zirkel. |
| d) E-Nummern nicht doppelt | ja | 290 Zeilen E1 bis E290, keine doppelt. |
| e) Kein Regeltest, keine Ausnahmeliste, kein .fallowrc geändert | ja | git diff d8695a76f..HEAD berührt weder tests noch src, .fallowrc*, scripts/quality oder tests/lint. |
| e) Tests zu den Dokumenten grün | ja | Zwei Läufe mit --maxWorkers=1: 14 Dateien mit 221 Fällen (unter anderem project-kit*, wertstrom*, pr-akten, pr-record*, ueberblick*, nachtlauf-tickets, doc-readers) und 7 Dateien mit 125 Fällen aus tests/lint (adr-nummern, doku-suite, entscheidungen, core-glieder, doc-kommentare, plugin-removal-list, grenzen). Alle grün. |
| f) Keine Datei unter .scratch/*/factory/ | ja | git ls-tree -r HEAD: kein Treffer. |
| g) merge-tree gegen origin/main ohne Konflikt und ohne Änderung | ja | git merge-tree --write-tree HEAD origin/main ergibt 052d8d134, gleich HEAD^{tree}; Merge-Basis ist b26e44f0d. |
| Dokumente vollständig und sauber | ja | Keine toten Links in den geänderten Markdown-Dateien, keine Konfliktmarken. Keine Rechnerpfade und keine Sitzungskennungen in den geänderten Dateien; der Commit entfernt alte Pfade unter C:\Users. |
| REL-88, REL-109 und die fehlenden acht Tickets (kit und stand) erledigt | ja | E279 steht im Plan. native-pull-requests/27 bis 29, azure-devops/20, reliability/17, design-studio/41, agent-inbox/66 und agent-driven-interactions/82 liegen im Stand und stehen mit Stufe im Baubericht. c-releases.md, c-azure-devops.md und e-host-dienste.md ordnen die neuen Einträge und Glieder ein. |
| Neues Kriterium in geteilte-domaene/17 (Akte der Fassung 4) ist gebaut | ja | Mit fixtures/pull-requests/fassung-4-azure.md ausgeführt: prs, pr, stand und blocker nennen die Datei als „hat eine unbekannte Fassung“, --json führt unsupported-version. Die ausgelagerten Kriterien stehen in geteilte-domaene/18. |

#### REL-122 · P2 · hält nicht auf · auf main: nein; auf dem Branch von #369 steht derselbe Satz, dort stimmt er noch: PR-Akte von #369 sagt noch „Gebaut ist noch keins“ und „Noch kein Code“

- **Stelle:** .minimap/pull-requests/pr-feature-zielarchitektur-umbau-36991ce.md, Abschnitte „Tickets“, „Änderungen“ und „Prüfung“
- **Grund:** Der Stand enthält die 17 gebauten Tickets von M1. Die Akte wurde in diesem Unterschied angefasst (285 Tickets, E290), der Satz blieb. Sie nennt auch ADR 0059 nicht. Die offenen P0 und P1 aus main stehen nur im Baubericht. Es hält nicht auf: Der Baubericht im selben Commit ist richtig, und Nutzer der App sind nicht betroffen.
- **Vorschlag:** Nach dem Übertrag mit update-pr die Beschreibung von #369 und die Akte nachziehen: M1 gebaut, ADR 0059, die drei P0 und fünf P1 aus main mit Ticket.

#### REL-123 · P2 · hält nicht auf · auf main: nein: docs/projekt-kit.md nennt die Grenze zu Azure DevOps nicht

- **Stelle:** docs/projekt-kit.md
- **Grund:** Akten der Fassung 4 meldet das Kit als nicht lesbar. Das steht jetzt in geteilte-domaene/17 und 18, aber nicht in der Anleitung (Rest von KIT-29). Die Ausgabe selbst nennt Datei und Grund, darum kein Schaden.
- **Vorschlag:** Einen Satz mit Verweis auf geteilte-domaene/18 ergänzen.

#### REL-124 · P2 · hält nicht auf · auf main: nein; main hat je ein Ticket mit diesen Nummern, das zweite kommt vom Plan. Andere Bereiche haben auch auf main doppelte Nummern: Doppelte Ticketnummern agent-inbox/60, 61 und 62

- **Stelle:** .scratch/agent-inbox/issues/60-*, 61-*, 62-*
- **Grund:** Nicht neu: Die Doppelung liegt schon auf d8695a76f und auf dem Branch von #369. Verweise wie agent-inbox/60 im Plan sind mehrdeutig, Verweise mit Dateinamen stimmen. Betroffen ist nur, wer die Tickets baut.
- **Vorschlag:** Vor dem Bau dieser Tickets die drei des Plans neu nummerieren und die Verweise nachziehen.

#### REL-125 · P2 · hält nicht auf · auf main: nein, den ADR gibt es dort nicht: Kopf von ADR 0059 nennt E270 nicht

- **Stelle:** docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md, erster Absatz
- **Grund:** Der Text zu `minimap token grant` folgt jetzt E270. Die Liste der Entscheidungen im Kopf endet bei E262.
- **Vorschlag:** E270 in der Aufzählung ergänzen.

**Nicht geprüft:**

- CI-Lauf auf 4576046ce, quality:static und quality:change (Komplexität, CRAP, Duplikate) auf diesem Commit; REL-101, REL-105 und REL-108 (quality:static rot durch zwei verschobene Tests) galten für 263e379c2, nicht für d8695a76f
- Volle Testläufe, vue-tsc, tsconfig.node.json, Build, E2E, die übrigen Regeltests unter tests/lint
- run.ts unter der Typprüfung von tsconfig.node.json; tsconfig.scripts.json lief grün
- macOS und Windows, Fälle mit ::1 und Git ab 2.45
- Ob die acht Fehler auf origin/main gleich auftreten: aus der vorigen Prüfung übernommen, nicht neu nachgestellt
- Inhalt der neuen Tickets und Einordnungen im Einzelnen; geprüft sind Form, Nummern, Blocker, Verweise und Zahlen
- Die Angabe „109 Tickets warten auf keinen Pull Request“ und die Zahlen je Meilenstein im Bauauftrag
- Die Beschreibung von #369 auf GitHub
