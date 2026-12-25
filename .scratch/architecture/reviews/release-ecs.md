# Freigabe: ECS über Katalog, CLI und MCP

Geprüfter Commit: `683a70344` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteil:** Produkt nicht frei · UX nicht frei · Architektur nicht frei. Das Paket ist **nicht frei**.

## Produkt: nicht frei

Der Weg durch das Tor funktioniert: Lesen, Ändern mit Fassungsprüfung, Rechte und Widerruf sind über CLI und MCP gleich, und 98 Tests in 8 Dateien sind grün. Vier Befunde halten auf: `minimap ecs` geht mit JSON-Argument weiter am Tor vorbei und meldet Erfolg, ohne zu speichern (ECS-1), der Bruch für Skripte fehlt in docs/breaking-changes.md (ECS-2), das Howto verspricht eine Funktion ohne App, die scheitert (ECS-3), und origin/main nutzt Fassung 1.2 schon für andere Operationen (neu). ECS-1 bis ECS-7 sind an 683a70344 alle offen; ECS-1 bis ECS-4 habe ich dort selbst bestätigt, ECS-5 bis ECS-7 stützen sich auf die Review-Sitzung und den gelesenen Code.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Paket das Problem aus dem Plan (ein Katalog, ein Tor, gleiche Antwort über jedes Gesicht)? | nein | Teilweise. Vier Operationen stehen im Katalog (src/shared/agent-api/catalog.ts), und die Parität ist getestet (tests/unit/main/app/face-parity.test.ts, 31 Tests grün). Aber src/main/app/minimap-cli.ts, isPublicEcs, lässt JSON-Argument, explain und replay am Tor vorbei. Selbst gebaute CLI mit Token und ohne App: `ecs edit '{"expectedRevision":0,"gap":32}'` ergibt ok:true, Exit 0; `ecs edit --expected null --gap 32 --json` ergibt app-not-running, Exit 5. Das widerspricht A3, E31 und Zeile 793 des Plans. |
| 2. Für sich nutzbar, auch ohne die späteren Meilensteine | ja | Lesen und Ändern des Produktmodells laufen in face-parity.test.ts („zwei Clients …“) vollständig über CLI, HTTP und stdio, ohne offenes Studio und ohne Fenster. Voraussetzung ist die laufende App. Aktivieren kommt erst mit design-studio/33; das ist im Howto benannt („Aktiviert wird nie“). |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen (keine Hooks, keine fremde Konfiguration) | ja | git diff --stat der drei Commits: nur Katalog, Handler, Port, CLI, Wörter, Dokumente und Tests. Keine Hooks, keine Provider-Konfiguration, kein neuer MCP-Server; die Werkzeuge hängen am vorhandenen Server `minimap`. |
| 4. Vorsichtig mit laufender Arbeit | ja | src/main/studio/ecs-model.ts, setGap: `expected` ist Pflicht, und `save` prüft den Stand noch einmal an der Datei. Doppelte und veraltete Aufträge enden mit revision-changed (face-parity.test.ts, ecs-handlers.test.ts). Es wird nichts still überschrieben. Rest: Bei offenem Entwurf bleibt nach einer Agentenänderung nur das Neuladen (ECS-7). |
| 5. Ruhig: nichts drängt sich auf, keine unerwarteten Kosten oder Starts | ja | Die CLI startet die App nie, selbst ausgeführt: app-not-running, Exit 5. Fehlt der Zugriff, kommt sofort access-pending ohne Warten (face-parity.test.ts, „mit Token antwortet das Tor“). Kein Modellaufruf. ecs.edit aktiviert die Regel nicht (src/main/studio/ecs-model.ts). |
| 6. Status auch als Wort | ja | Neue Gründe haben Wörter in beiden Sprachen: src/shared/i18n/de/agent-cli.ts und en/agent-cli.ts, de/mcp-server.ts und en/mcp-server.ts („Konflikt“, „Modell nicht lesbar“, „Fassung passt nicht“, „Modell voll“, in agent-cli.ts dazu „nicht verfügbar“). Ausgabe der CLI: „Minimap läuft nicht (app-not-running)“. |
| 7. Brechende Änderungen in docs/breaking-changes.md | nein | grep nach „ecs“ in docs/breaking-changes.md findet keinen Eintrag zu `minimap ecs`, und keiner der drei Commits ändert die Datei. Selbst ausgeführt ohne App: `ecs list` ohne Token ergibt JSON und Exit 0, mit Token leeres stdout und Exit 5. Auf origin/main ging jedes `ecs` an ecsCli. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | nein | Gut: Alle Kriterien der Tickets 33 und 35 sind offen, und die fehlenden Abos sind benannt. Falsch: docs/howto/ecs-cli-mcp.md sagt für ecs.list und ecs.simulate „Ohne App möglich: ja“; das Beispiel `ecs simulate --top 95 --second null --keyed` endet ohne App mit Exit 5. docs/architecture.md:253 nennt die Projektintegration noch „spätere“. Volllaufen der Historie und Konflikt mit offenem Entwurf fehlen im Howto. |
| 9. Daten bestehender Nutzer vorwärts und rückwärts verträglich | ja | src/main/studio/ecs-model.ts schreibt über den vorhandenen productModel, also mit gleicher Datei und gleichem Schema. In src/shared/studio/product-model.ts ist nur das Schema umbenannt und exportiert. Es gibt kein neues Dateiformat. tests/unit/main/studio/ecs-model.test.ts (3) und design-studio.test.ts (6) sind grün. Keine Probe mit einer Modelldatei aus einer alten Version. |

### ECS-1 · P1 · hält auf: `minimap ecs` mit JSON-Argument, `explain` und `replay` geht am Tor vorbei; `edit` meldet Erfolg, ohne zu speichern

- **Stelle:** src/main/app/minimap-cli.ts (isPublicEcs); tests/unit/main/app/face-parity.test.ts („die öffentliche Form bleibt“)
- **Grund:** Selbst nachgestellt mit der gebauten CLI, gesetztem Token und ohne App. `ecs edit '{"expectedRevision":0,"gap":32}'` ergibt ok:true, Exit 0, und nichts ist gespeichert. Dieselbe Änderung mit Flags fragt die App. `ecs inspect '{"id":"studio:model"}'` ergibt invalid, obwohl die Kennung mit `--id` gilt. Ein Agent hält die Änderung so für erledigt. Das widerspricht A3 und E31; Ticket 35 sollte diesen Weg ablösen.
- **Vorschlag:** Die Entscheidung der Review-Sitzung umsetzen: Das JSON-Argument wird eine zweite Schreibweise der Katalogeingabe, `explain` und `replay` werden lesende Operationen mit Stufe `view`. Den Test der öffentlichen Form entsprechend ersetzen.

### ECS-2 · P1 · hält auf: Geändertes Verhalten von `minimap ecs` in Sessions mit Token fehlt in docs/breaking-changes.md

- **Stelle:** docs/breaking-changes.md (kein Eintrag)
- **Grund:** Ein Skript mit `minimap ecs list` oder `inspect` bricht in einem Minimap-Terminal ohne eigenes Zutun: vorher JSON und Exit 0, jetzt ohne App leeres stdout und Exit 5. Selbst nachgestellt. Der Kopf der Datei verlangt für Namen in Skripten von Nutzern einen Eintrag, und dieser Punkt ist Pflicht im Gebiet.
- **Vorschlag:** Einen Eintrag mit den neuen Operationen, dem Verhalten mit Token, Ausgabeform, Exitcodes und dem Weg für Skripte ergänzen. Zusammen mit ECS-1 schreiben, weil sich der Bruch dort noch vergrößert.

### REL-48 · P2 · hält auf: Fassung 1.2 der Agenten-API ist auf origin/main schon für andere Operationen vergeben

- **Stelle:** src/shared/agent-api/define-operation.ts:16; auf origin/main dieselbe Zeile seit 618a66ea4 (workflows/78), über PR #333 in main
- **Grund:** origin/main (443633fac) ist nicht in diesem Stand enthalten. Dort steht 1.2 für `autopilots.events`, `list`, `propose` und `withdraw`, hier für die vier `ecs.*`. `git merge-tree HEAD origin/main` zeigt: catalog.ts gibt einen Konflikt, die Zeile mit der Fassung bleibt ohne Konflikt '1.2'. Die eigene Regel im Kopf der Datei verlangt für neue Operationen eine höhere Nebennummer. Es hält auf, weil der Fehler beim Zusammenführen unbemerkt durchgeht und danach zwei verschiedene Kataloge dieselbe öffentliche Fassung tragen; ein Client kann an 1.2 dann nicht erkennen, ob es `ecs.*` gibt.
- **Vorschlag:** origin/main einarbeiten, beide Gruppen im Katalog behalten und AGENT_API_VERSION auf 1.3 setzen, dazu die Tests und die E2E-Erwartung, die '1.2' nennen. Danach die Tests der Gesichter am gemergten Stand wiederholen.

### ECS-3 · P2 · hält auf: Das Howto nennt `ecs.list` und `ecs.simulate` „ohne App möglich“, sie enden aber mit `app-not-running`

- **Stelle:** docs/howto/ecs-cli-mcp.md (Tabelle „Im Katalog der Agenten-API“); src/shared/agent-api/operations/ecs.ts (needsApp: false)
- **Grund:** Selbst nachgestellt: Das Beispiel aus dem Howto, `ecs simulate --top 95 --second null --keyed`, ergibt ohne App Exit 5, ebenso `ecs list` mit Token. Es hält auf, weil ehrlich dokumentierte Grenzen ein Pflichtpunkt sind und die Anleitung hier das Gegenteil des Verhaltens zusagt. Die Korrektur ist eine Spalte.
- **Vorschlag:** Nach der Entscheidung der Review-Sitzung die Spalte berichtigen: Alle vier brauchen heute die laufende App.

### ECS-4 · P2 · hält nicht auf: docs/architecture.md nennt die Projektintegration des ECS noch künftig

- **Stelle:** docs/architecture.md:253
- **Grund:** Am Text bestätigt: „Für die spätere Projektintegration über #280 …“ steht neben der Beschreibung der vorhandenen Operationen im selben Dokument. Ein Fehler nur für Leser der Architektur, ohne Folge in der App.
- **Vorschlag:** Den Absatz auf den Ist-Stand bringen und auf den Abschnitt zum Katalog verweisen.

### ECS-5 · P2 · hält nicht auf: Ein großes, präpariertes Produktmodell blockiert den Hauptprozess je Aufruf für Sekunden

- **Stelle:** src/main/studio/ecs-model.ts; src/shared/studio/ecs-objects.ts (nameIssue); src/shared/studio/product-definitions.ts (blockedIds)
- **Grund:** Messwerte der Review-Sitzung, von mir nicht wiederholt. Betrifft nur ungewöhnlich große Modelle nahe 1 MB und eine erteilte Stufe; der Leser ist älter als das Paket.
- **Vorschlag:** Titel und Kennungen je Liste einmal in Map und Set sammeln, dazu ein Test mit wachsender Eingabe.

### ECS-6 · P2 · hält nicht auf: Ein Agent kann die Historie des Modells füllen, danach speichert auch der Mensch nicht mehr

- **Stelle:** src/main/studio/ecs-revisions.ts (maxBytes, plan); src/main/studio/ecs-model.ts (setGap)
- **Grund:** Am Code bestätigt: Jede Änderung hängt eine ganze Revision an, und keine alte fällt weg. Die Zahlen (etwa 10 Änderungen bei 100 kB Inhalt) stammen aus der Review. Die Stufe „Steuern“ ist nötig, und der gespeicherte Stand bleibt lesbar. Die Grenze steht nicht im Howto.
- **Vorschlag:** Vor der Grenze einen Rest für den Menschen freihalten. Mindestens jetzt im Howto und in der Beschreibung von ecs_edit nennen und ecs_simulate zum Ausprobieren empfehlen.
- **Frage an den Nutzer:** Soll Minimap alte Revisionen des Produktmodells verdichten oder für Agenten früher ablehnen? Empfehlung: Agenten früher mit `model-full` ablehnen, weil so keine Historie verloren geht.

### ECS-7 · P2 · hält nicht auf: Ändert ein Agent das Modell bei offenem Studio, lässt sich der ungespeicherte Entwurf nur verwerfen

- **Stelle:** src/renderer/src/composables/use-product-document.ts (request, load); src/renderer/src/components/studio/model/ProductStudio.vue:87 (canSave)
- **Grund:** Am Code bestätigt: Nach `conflict` ist Speichern gesperrt, und der einzige Knopf lädt neu; er ersetzt den Entwurf und leert die Rücknahme. Es wird nichts still überschrieben, verworfen wird erst auf Klick, und der Agent braucht „Steuern“. Der Fall fehlt im Howto.
- **Vorschlag:** Bei einem Konflikt, der nur den Abstand betrifft, den neuen Stand als Basis nehmen und den Entwurf behalten. Bis dahin die Grenze im Howto nennen und ein Folgeticket anlegen.

### REL-49 · P2 · hält nicht auf: Der Kommentar in Ticket 33 zur Fassung ist überholt

- **Stelle:** .scratch/studio-ecs/issues/33-operationskatalog.md, Kommentar vom 25.12.2026
- **Grund:** Dort steht „`AGENT_API_VERSION` ist noch nicht erhöht“; seit 1c96c3755 steht sie auf 1.2. Eine Kleinigkeit, die beim Abhaken in die Irre führt.
- **Vorschlag:** Beim Setzen der endgültigen Fassung (siehe Befund zu 1.2) den Kommentar um einen Satz mit Commit ergänzen.

**Nicht geprüft:**

- Die laufende Electron-App: Anfrage und Erteilung des Zugriffs für `ecs.*` im Fenster, Anzeige in der MCP-Überwachung, Konflikt im offenen Studio (ECS-7) nur am Code gelesen.
- Die gebaute CLI gegen eine echte laufende App; ohne App selbst ausgeführt, mit App nur in den Tests über eine Tür im Speicher.
- Windows und macOS.
- Die Messwerte zu ECS-5 und ECS-6 habe ich nicht wiederholt.
- Eine Modelldatei, die eine ältere ausgelieferte Version geschrieben hat; die Verträglichkeit folgt aus dem unveränderten Schreibweg und Schema.
- Der Stand nach dem Einarbeiten von origin/main; nur die Konflikte mit git merge-tree angesehen.

## UX: nicht frei

Der Weg über Katalog, Freigabe und MCP funktioniert an der echten App: anfragen, erteilen, lesen, speichern, Konflikt, beenden und widerrufen, jeweils mit klarem Wort und Exitcode. Am Befehl `minimap ecs` hängt aber je nach Schreibweise, ob gespeichert wird, wo der Grund steht und welcher Exitcode kommt, auch mit Token (ECS-1). Das geänderte Verhalten in Sessions mit Token steht nicht in docs/breaking-changes.md (ECS-2); beide P1 sind am Commit offen, Punkt 8 ist damit nicht erfüllt.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Gebautes Programm gegen die laufende App (Bau des Commits 683a70344): simulate gibt access-pending, danach Anfrage in der Statusleiste, Erteilen, Antwort mit Exit 0; ebenso für Sehen und Steuern; edit speichert Fassung 1, eine Wiederholung endet mit revision-changed, derselbe Wert mit changed:false. Protokoll Bild ecs/cli-mit-app.txt, Bild Bild ecs/04-anfrage-steuern.png. Gilt für die Form mit Flags; zur JSON-Form siehe Punkt 8. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Bild ecs/cli-mit-app.txt und cli-ohne-app.txt im selben Ordner. Leer: Umgebung ohne Modell gibt expected:null und copy:null. Gesperrt: no-caller, access-pending, access-revoked, Exit 3. Fehler: app-not-running Exit 5, invalid-input Exit 2, revision-changed Exit 6. Einen Ladezustand gibt es nicht: Jeder Aufruf antwortet einmal, access-pending kommt sofort. unavailable, model-invalid, incompatible-version und model-full nur über die grünen Tests (194 bestanden, Bild ecs/tests.txt). |
| 3. Tastatur und Fokus | entfällt | Am Diff nachgewiesen: eda3a14d4, eecbab1fc und 1c96c3755 ändern keine Datei unter src/renderer (git diff --name-only … -- src/renderer packages ergibt je 0 Zeilen). Neu im Fenster sind nur vier Wörter in der vorhandenen Aufrufliste. Stichprobe: „Details“ öffnet mit Enter, der Fokus bleibt sichtbar auf dem Knopf, Bild ecs/07b-aufrufe-dunkel.png |
| 4. schmale Breite | ja | Aufrufliste mit den neuen Werkzeugen und Ergebniswörtern bei 620 px Fensterbreite, nichts abgeschnitten: Bild ecs/09b-aufrufe-schmal.png |
| 5. hell und dunkel | entfällt | Kein Stil und keine Komponente im Diff (0 Dateien unter src/renderer), und die App hat nur ein dunkles Aussehen: src/renderer/src/components/canvas/CanvasView.vue:51 „Die App ist immer dunkel“. Mit emulierter heller Systemvorgabe sah das Fenster gleich aus: Bild ecs/08b-aufrufe-hell.png |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Die neuen Gründe stehen in src/shared/i18n/de und en, je in agent-cli.ts und mcp-server.ts. CLI in beiden Sprachen aufgerufen: „Eingabe ungültig“ / „Invalid input“, „Minimap läuft nicht“ / „Minimap is not running“ (Bild ecs/cli-weitere.txt). Die Beschreibungen der Befehle sind absichtlich nur englisch (Kopf von src/shared/i18n/de/agent-cli.ts). Einschränkung: Die öffentliche Form gibt gar keine Wörter aus, siehe Punkt 8. |
| 7. Status auch als Wort | ja | Aufrufliste zeigt „ok“, „Konflikt“, „Eingabe ungültig“, „Operation unbekannt“ (Bild ecs/09b-aufrufe-schmal.png); die Statusleiste „fragt an“, „liest mit“, „sieht mit“, „steuert“ (Bild ecs/cli-mit-app.txt). |
| 8. bei Befehlen: Hilfe, Fehlertexte, Exitcodes, Verständlichkeit | nein | Bild ecs/cli-mit-app.txt: mit laufender App und erteiltem Steuern speichert `ecs edit --expected … --gap 32`, während `ecs edit '{"expectedRevision":0,"gap":32}'` ok:true und Exit 0 gibt, ohne zu speichern; `ecs inspect '{"id":"studio:model"}'` gibt invalid mit Exit 1, mit --id Exit 0. Bild ecs/cli-ohne-app.txt: `ecs foo` JSON auf stdout und Exit 1, `view foo` Text auf stderr und Exit 2. explain und replay fehlen in der Hilfe. Ursache src/main/app/minimap-cli.ts:77-89. |

### ECS-1 · P1 · hält auf: `minimap ecs` wirkt je nach Schreibweise anders: JSON-Argument, explain und replay gehen auch mit Token am Tor vorbei

- **Stelle:** src/main/app/minimap-cli.ts:77-89 (isPublicEcs)
- **Grund:** Am Commit offen und an der laufenden App selbst nachgestellt. Mit Token und erteiltem Steuern meldet `ecs edit` mit JSON-Argument ok:true und Exit 0, das Modell bleibt aber unverändert; nur die Form mit Flags speichert. Ein Agent hält die Änderung für erledigt. `ecs inspect '{"id":"studio:model"}'` ist invalid, über --id oder MCP gültig. A3 nennt ecs nicht unter den Ausnahmen, E31 schließt einen Zugriff am Tor vorbei aus.
- **Vorschlag:** Bei den vier Katalogverben ein JSON-Argument als Eingabe der Katalogoperation lesen und durch das Tor schicken. explain und replay in den Katalog aufnehmen oder als Ausnahme im Plan entscheiden.
- **Frage an den Nutzer:** Soll die alte Form von `minimap ecs` (JSON-Argument, explain, replay, ohne App) wegfallen? Empfehlung: ja für das Programm `minimap`. Dann hat ein Befehl genau eine Wirkung, und die Rechnung ohne App bleibt über den Server `studio` erreichbar.

### ECS-2 · P1 · hält auf: Das geänderte Verhalten von `minimap ecs` in Sessions mit Token fehlt in docs/breaking-changes.md

- **Stelle:** docs/breaking-changes.md (kein Treffer für `minimap ecs`); Verhalten in src/main/app/minimap-cli.ts:77-81
- **Grund:** Am Commit offen. Nachgestellt ohne laufende App: `ecs list` ohne Token gibt JSON und Exit 0, mit Token leeres stdout, Text auf stderr und Exit 5. In Sessions, die Minimap startet, ist das Token gesetzt; ein Skript dort bricht also ohne eigenes Zutun.
- **Vorschlag:** Eintrag mit Fassung 1.2, den vier Verben, neuer Ausgabeform und neuen Exitcodes sowie dem Weg für Skripte (`--json` und laufende App). Zusammen mit der Behebung von ECS-1 schreiben.

### REL-50 · P2 · hält nicht auf: Unbekannter oder fehlender Befehl unter `ecs` antwortet anders als überall sonst, und die Hilfe verschweigt die zweite Form

- **Stelle:** src/main/app/minimap-cli.ts:77-89; Hilfe in src/shared/agent-api/cli-face.ts (cliHelp)
- **Grund:** `minimap ecs`, `ecs foo` und `ecs list extra` geben nacktes JSON auf stdout und Exit 1, mit und ohne Token. `view foo` gibt „Befehl unbekannt“ auf stderr und Exit 2, ebenso `ecs foo --json` die Hülle mit Exit 2. explain und replay stehen in keiner Hilfe; `ecs explain --help` zeigt nur die allgemeine Liste. Hält allein nicht auf: Der Exitcode ist nie 0, und die Ursache ist dieselbe wie bei ECS-1.
- **Vorschlag:** Mit ECS-1 beheben: Unbekannte Verben und überzählige Argumente unter `ecs` an parseCli geben. Bleiben explain und replay, müssen sie in der Hilfe stehen.

### REL-51 · P2 · hält nicht auf: Die Hilfe reicht nicht, um `ecs edit` und `ecs simulate` ohne Dokumentation richtig aufzurufen

- **Stelle:** src/shared/agent-api/operations/ecs.ts:38-95; src/shared/agent-api/cli-face.ts (flagUsage, cliHelp)
- **Grund:** `--expected <json>`, `--second <json>` und `--source <json>` ohne Form oder Beispiel; keine Grenzen (gap 0 bis 100, Punkte 0 bis 100); `--keyed` sieht aus wie ein Pflichtschalter, dass `--keyed=false` nötig ist, steht nirgends. Die Texte verweisen in der CLI auf MCP-Namen („Pass expected from ecs_inspect“). Der Fehler sagt nur „Eingabe ungültig“, nicht welches Feld. Hält nicht auf: Das MCP-Schema nennt Formen und Grenzen, das Howto hat Beispiele, und die knappe Hilfe kommt aus dem älteren CLI-Gesicht.
- **Vorschlag:** In der Hilfe je Flag Grenzen und Form aus dem JSON-Schema zeigen, Pflichtschalter als `--keyed=<true\|false>` schreiben, bei invalid-input den Namen des Felds nennen, je Befehl ein Beispiel.

### ECS-3 · P2 · hält nicht auf: `ecs.list` und `ecs.simulate` gelten als ohne App möglich, antworten aber app-not-running

- **Stelle:** src/shared/agent-api/operations/ecs.ts:34-45 und 82-95; docs/howto/ecs-cli-mcp.md, Spalte „Ohne App möglich“
- **Grund:** Am Commit offen, nachgestellt: Das Howto-Beispiel `ecs simulate --top 95 --second null --keyed` endet ohne App mit Exit 5. Hält nicht auf, denn der Grund ist verständlich und nichts geht verloren.
- **Vorschlag:** Die Spalte auf den Ist-Stand bringen oder die beiden Operationen im Programm selbst beantworten, sobald das am Tor vorbei erlaubt ist.

### ECS-7 · P2 · hält nicht auf: Schreibt ein Agent bei offenem Studio, lässt sich der ungespeicherte Entwurf nur noch verwerfen

- **Stelle:** src/renderer/src/components/studio/model/ProductStudio.vue:87; src/main/studio/ecs-model.ts:37
- **Grund:** Jetzt im Fenster bestätigt (bisher nur am Code und mit nachgebautem Store): Entwurf angelegt, Agent speichert gap 44. Das Studio zeigt nichts davon, „Änderungen speichern“ führt zum Hinweis „Die Grundlage hat sich geändert“ und bleibt danach gesperrt, einziger Ausweg ist „Gespeicherten Stand laden“. Bild Bild ecs/12-konflikt.png. Hält nicht auf: Der Nutzer hat „Steuern“ selbst erteilt, der Hinweis nennt die Folge, und verworfen wird erst auf Klick.
- **Vorschlag:** Folgeticket: Hat nur der Abstand gewechselt, den neuen Stand als Basis nehmen und den Entwurf behalten; mindestens die Grenze im Howto nennen.
- **Frage an den Nutzer:** Darf ein Agent mit „Steuern“ das Produktmodell ändern, während du im Studio ungespeicherte Änderungen hast? Empfehlung: für diesen Stand hinnehmen und als Grenze nennen, das Zusammenführen als Folgeticket.

### REL-52 · P2 · hält nicht auf: Zwei gleichnamige Werkzeuge `ecs_edit` mit verschiedener Wirkung an den Servern `studio` und `minimap`

- **Stelle:** src/shared/studio/studio-mcp.ts:35-44 und src/shared/agent-api/operations/ecs.ts:65-80
- **Grund:** Die Review-Sitzung führt das nur als offene Frage 3. Am Server `studio` gibt `ecs_edit` eine Kopie zurück und nimmt `expectedRevision`, an `minimap` speichert es und nimmt `expected`. Hält nicht auf: Die Beschreibungen sagen es richtig („Does not write or activate it“ gegen „Saves a new minimum gap“), und die Eingaben schließen sich gegenseitig aus, eine Verwechslung endet also mit einer Ablehnung.
- **Vorschlag:** Am Server `studio` umbenennen (etwa `ecs_draft`) oder dort entfernen, sobald ECS-1 entschieden ist.

**Nicht geprüft:**

- Das gepackte Programm `bin/minimap` und `ecs` als erstes Argument der App: geprüft ist das Bündel aus scripts/package/minimap-cli-bundle.mjs mit Node unter Linux, nicht das SEA-Paket, nicht macOS und Windows.
- Das Token einer Session, die Minimap startet (MINIMAP_AGENT_TOKEN), an der laufenden App: Dort lief alles mit einem Client-Token. Das Session-Token ist ohne App sowie im grünen Paritätstest geprüft.
- Die vier Gründe unavailable, model-invalid, incompatible-version und model-full an der laufenden App, nur über Tests und Katalogwörter.
- Die Oberfläche auf Englisch im Fenster: nur am Katalog und an der CLI geprüft.
- MCP über stdio an der laufenden App, nur über den Paritätstest.
- ECS-4, ECS-5 und ECS-6 (Dokument, Laufzeit, volle Historie) liegen außerhalb des Gebiets UX und sind nicht nachgeprüft.
- Nebenbei gesehen, nicht aus diesem Paket: Ein Zugriff mit Frist 15 Min. steht direkt nach dem Erteilen als „noch 16 Min.“ in den Einstellungen (Rundung in src/renderer/src/agent-access/access-view.ts:21, Ursache nicht verfolgt).

## Architektur: nicht frei

Die vier ECS-Operationen sind sauber gebaut: Schichten, Stufen, Handler hinter dem Tor und Ausnahmelisten stimmen. Vier P1 halten auf: Der Merge eda3a14d4 macht den Regeltest typenpaket rot (neu), der Stand kollidiert mit dem heutigen origin/main samt doppelt vergebener API-Fassung 1.2 (neu), und ECS-1 (minimap ecs am Tor vorbei) sowie ECS-2 (fehlender Eintrag in breaking-changes.md) sind unverändert offen. Nach dem Holen von main entsteht ein anderer Commit, der eine neue Freigabe braucht.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L1 bis L8 | nein | L4 (ein Katalog, ein Tor) verfehlt: src/main/app/minimap-cli.ts:77-89, src/main/index.ts:11-17 und src/shared/studio/studio-mcp.ts:29-44 rufen ecsCli/callEcs direkt (ECS-1). L1 bis L3 für die vier Operationen erfüllt: callerScope ohne Fenster in src/main/agent-api/ecs/handlers.ts, Schemas, Stufe, Wirkung und Gründe in src/shared/agent-api/operations/ecs.ts. L5 bis L8 berührt das Paket nicht: kein Harness, kein Terminal, keine Session, keine fremde Konfiguration im Diff. |
| 2a. A2 (jede fachliche Fähigkeit ist eine Operation) | ja | Das Paket legt keinen Eintrag im Fenstervertrag an. Lesen und Abstand des Produktmodells sind jetzt Operationen; den Weg des Fensters (src/main/ipc/plugins/design-studio/studio.ts ruft productModel) hängt planmäßig design-studio/33 um. Für dieses Inkrement erfüllt, A2 im Ganzen erst mit Schritt 9. |
| 2b. A3 (alle Gesichter rufen dieselben Handler hinter demselben Tor) | nein | Nachgestellt mit runMinimapCli, gesetztem Token und Türattrappe: ecs edit '{"expectedRevision":0,"gap":32}' ergibt 0 Anfragen an die Tür und Exit 0; ecs edit --expected null --gap 32 --json ergibt 1 Anfrage. ecs explain mit Token: 0 Anfragen. ecs steht nicht in der abschließenden Ausnahmeliste von A3. |
| 2c. A4 (die CLI kann, was die App kann) | ja | Alle vier Operationen als Befehl mit Flags; tests/unit/main/app/face-parity.test.ts 31 von 31 grün (Tor, CLI, HTTP-MCP, stdio-MCP). Nur für dieses Inkrement. |
| 2d. A5 (Agent findet Operationen, strukturierte Ergebnisse) | nein | Für die vier Operationen erfüllt (tools/list, Hülle, geschlossene Gründe). explain und replay stehen nicht im Katalog, also auch nicht in tools/list des Servers minimap; ihre Antworten und jede Antwort der JSON-Form kommen ohne Hülle { apiVersion, ok, ... } (nachgestellt). Teil von ECS-1. |
| 2e. A11 (Stufe folgt der Wirkung) | ja | src/shared/agent-api/operations/ecs.ts: ecs.edit write mit control, ecs.inspect see, ecs.list und ecs.simulate view. Geprüft in face-parity.test.ts (view und see bekommen für ecs.edit access-pending, nichts geschrieben) und ecs-handlers.test.ts, 20 von 20 grün. |
| 3.1 Neuer Fenstereintrag ohne Operation | ja | Diff der drei Commits enthält keine Datei unter src/shared/contract oder src/renderer. |
| 3.2 Gesicht am Tor vorbei; Gruppenticket ändert Gesichter | nein | src/main/app/minimap-cli.ts:77-89 (ECS-1). Dass 35 die CLI ändert, ist sein Auftrag. |
| 3.3 Schreibend unter control, Erteilung ohne Merkmal | ja | ecs.edit verlangt control; keine Operation erteilt Zugriff oder aktiviert eine Regel (src/main/studio/ecs-model.ts ruft nur load und save). |
| 3.4 Zweiter Schreiber in eine Session | ja | Kein Bezug zu Sessions oder PTY im Diff. Am Produktmodell prüft save die Revision (src/main/studio/ecs-model.ts:25-38). |
| 3.5 Lauf am Harness vorbei, Eingriff in Terminal-Sessions | entfällt | Der Diff berührt weder Harness noch Provider noch Terminals. |
| 3.6 Neues core-Sonderrecht | ja | tests/lint/core-glieder.test.ts 37 von 37 grün; das Paket ändert core-glieder-erlaubt.ts nicht (git diff eda3a14d4^1 1c96c3755). core.files und core.studioProfile hatte das Design-Studio schon. |
| 3.7 Einstellung an der Schicht vorbei | ja | Keine Einstellung im Diff; tests/lint/profilzugriffe.test.ts 2 von 2 grün. |
| 3.8 electron außerhalb des Adapters, Fenster statt Umgebung, no-window | ja | tests/lint/grenzen.test.ts 61 von 61 grün; src/main/agent-api/ecs/handlers.ts nimmt überall callerScope, keine Operation braucht ein Fenster. |
| 3.9 Neuer Import des Rahmens in einen Fachbereich | ja | Das Paket ändert keine Datei unter src/renderer. |
| 3.10 Neuer Wert in festen Listen des Rahmens | ja | Keine der Listen im Diff. Der Beitrag ecsModel liegt im Hauptprozess (src/main/ipc/plugins/contributions.ts), nach dem Muster von agentChats. |
| 3.11 Still geändertes Verhalten oder Gespeichertes | nein | Exitcode und Ausgabe von minimap ecs mit Token geändert, ohne Eintrag in docs/breaking-changes.md (ECS-2); die Datei ist seit den Merges unverändert. Geänderte expect-Zeilen: nur Fassung 1.1 auf 1.2 und die erweiterte Katalogliste, keine geschwächt. |
| 4. Schichten und Tor | nein | Schichten in Ordnung: fallow mit .fallowrc.jsonc und .fallowrc.main.jsonc (Grenzen, Zyklen) in einer Kopie des Commits ohne Befund; richtungen 46/46, ordner-des-hauptprozesses 35/35, zone-der-erweiterungen 46/46 grün. Das Tor wird umgangen (ECS-1). |
| 5. Ausnahmelisten geschrumpft, kein Regeltest abgeschwächt | ja | Das Paket ändert keine Datei unter tests/lint, .fallowrc* oder eslint*. Ganzer Baum gegen origin/main: core-glieder-erlaubt.ts zwei Zeilen von git weg, neun für interactions dazu (verlangt durch erweiterungen/63); eslint-suppressions.json eine Zeile weniger; .fallowrc* nur neue Zonen und Einstiege; electronExceptions ersetzt die Freigabe von ganz src/main/app durch sechs Dateien, also strenger. Der rote Regeltest typenpaket ist ein eigener Befund. |
| 6. Keine Doppelwege | nein | Zwei Formen von minimap ecs und zwei Werkzeuge ecs_edit mit verschiedener Wirkung: Server studio gibt eine Kopie zurück (src/shared/studio/ecs-operations.ts), Server minimap speichert (src/main/agent-api/ecs/handlers.ts). Kein Doppelweg zu anderen M1-Paketen gefunden; ein Schreibweg productModel, ein Auswerter. |
| 7. Zusammenspiel mit dem App-Rahmen (#357) | ja | git merge-tree HEAD fork/pr-357/stand (a32b6cfaa): Konflikte nur in docs/architecture.md:475 (Absatz der Regeln) und docs/howto/entwicklungsbefehle.md:6, beide nicht aus diesem Paket; nach dem Bauauftrag im Rahmen-Branch zu lösen. Keine Renderer-Datei im Paket. |
| 8. docs/architecture.md und ADRs sagen, was gebaut ist | nein | docs/architecture.md:253 nennt die Projektintegration noch künftig (ECS-4); Zeilen 195 und 197 sagen „3 Operationen“, der Katalog hat sieben. Zeile 447 stimmt. ADR 0034 widerspricht dem Paket nicht. |
| Berührte Regeltests einzeln grün | nein | npx vitest run --project lint tests/lint/typenpaket.test.ts: 1 failed, 4 passed (shared/contract/events/index.d.ts veraltet). Grün: richtungen, grenzen, core-glieder, ordner-des-hauptprozesses, ergebnisformen, plugin-removal-list, reichweite-der-shells, luecken-der-regeln, unterdrueckungen, profilzugriffe, adr-nummern, anker-mit-rueckfall, marken-an-raendern, feste-texte, entscheidungen, doc-kommentare, zone-der-erweiterungen. |
| Stand passt auf das aktuelle main | nein | git merge-tree --write-tree HEAD origin/main (ddaeddabf): Konflikte in 23 Dateien, darunter src/shared/agent-api/catalog.ts, src/main/agent-api/handlers.ts, agent-api-parts.ts, agent-api-wiring.ts, monitor.ts und vier Textkataloge. |

### REL-53 · P1 · hält auf: Der Merge von studio-ecs/33 macht den Regeltest typenpaket rot, damit scheitern check:push und der Entwurfslauf der CI

- **Stelle:** packages/extension-api/types/shared/contract/events/index.d.ts:105 und :268; tests/lint/typenpaket.test.ts:73
- **Grund:** Ausgeführt an 683a70344: 1 failed, 4 passed. Die erzeugte Datei hat state: "off" \| "active" \| "paused", eingecheckt ist "off" \| "paused" \| "active". Eingegrenzt mit Kopien der Commits: 58267f116 und origin/main sind grün, ab eda3a14d4 ist die Datei veraltet. Inhaltlich ist es nur die Reihenfolge der Union, der Test vergleicht aber wörtlich. typenpaket steht in RULE_TESTS (scripts/lib/check-push.mjs:21), und scripts/lib/draft-tests.mjs:79 fährt diese Tests im Entwurfslauf. „Entwurf grün“ ist so nicht zu bekommen.
- **Vorschlag:** Nach dem Holen von main einmal MINIMAP_API_TYPES=write npx vitest run --project lint tests/lint/typenpaket.test.ts laufen lassen und die Datei committen. Als Folgearbeit Unions im Erzeuger sortieren, damit ein fremder Import die Reihenfolge nicht mehr verschiebt.

### REL-54 · P1 · hält auf: Der Stand kollidiert mit dem heutigen origin/main, und die API-Fassung 1.2 ist dort schon vergeben

- **Stelle:** src/shared/agent-api/define-operation.ts:16; src/shared/agent-api/catalog.ts; src/main/agent-api/handlers.ts; src/main/app/agent-api-parts.ts; src/main/app/agent-api-wiring.ts
- **Grund:** #333 und #378 sind seit heute in main (ddaeddabf); der Baubericht sagt noch, main habe nichts Neues. merge-tree zeigt 23 Dateien mit Konflikt, viele davon aus diesem Paket. Bei einem Konflikt startet GitHub keinen Lauf (Bauauftrag, Schritt 7). Dazu ein stiller Bruch: main hat AGENT_API_VERSION schon auf 1.2 gesetzt, für vier Operationen autopilots.*. Beide Seiten ändern die Zeile gleich, Git mergt sie ohne Konflikt; dieselbe Nummer stünde dann für zwei verschiedene Kataloge. Der Kopf der Datei verlangt für neue Operationen eine höhere Nebennummer. Außerdem verlangt face-parity.test.ts je Operation ein Beispiel (Record<Id, ...>), für autopilots.* fehlt es.
- **Vorschlag:** origin/main holen und die Konflikte so lösen, dass beide Bereiche im Katalog, im Register und in den Texten stehen. AGENT_API_VERSION auf 1.3 setzen, Beispiele für autopilots.* in face-parity.test.ts ergänzen, das Typenpaket neu schreiben. Danach dieses Paket am neuen Commit erneut freigeben lassen.

### ECS-1 · P1 · hält auf: minimap ecs geht in der JSON-Form sowie mit explain und replay am Tor vorbei, auch mit Token

- **Stelle:** src/main/app/minimap-cli.ts:77-89; src/main/index.ts:11-17; src/shared/studio/studio-mcp.ts:29-44
- **Grund:** Offen, am Commit nachgestellt: ecs edit '{"expectedRevision":0,"gap":32}' mit Token endet mit Exit 0 ohne Frage an die Tür und speichert nichts, ecs edit --expected null --gap 32 fragt die Tür. ecs inspect '{"id":"studio:model"}' ergibt invalid, mit --id fragt es die Tür. Das verletzt A3 (abschließende Ausnahmen), E31 („Einen Zugriff am Tor vorbei gibt es nicht“) und Abweichung 2. Plan Zeile 793 weist die Behebung 33 und 35 zu; design-studio/33 setzt sie voraus. Kein Datenleck: Die öffentliche Form liest nur mitgelieferte und übergebene Daten. Gleichnamige Werkzeuge ecs_edit an den Servern studio und minimap wirken verschieden.
- **Vorschlag:** In minimap ein JSON-Argument der vier Verben als Eingabe der Katalogoperation lesen und durch das Tor schicken; explain und replay als lesende Operationen mit Stufe view aufnehmen; den Zweig ecs in src/main/index.ts streichen oder auf dasselbe Programm verweisen. Den Test „die öffentliche Form bleibt“ entsprechend umstellen.
- **Frage an den Nutzer:** Soll jede Form von minimap ecs durch das Tor gehen, oder bleibt die öffentliche Form auf mitgelieferten Daten als benannte Ausnahme von A3? Empfehlung: alles durch das Tor, weil derselbe Befehl sonst je nach Schreibweise speichert oder nicht. Eine Ausnahme bräuchte eine Entscheidung im Plan.

### ECS-2 · P1 · hält auf: Das geänderte Verhalten von minimap ecs in Sessions mit Token fehlt in docs/breaking-changes.md

- **Stelle:** docs/breaking-changes.md (kein Eintrag); src/main/app/minimap-cli.ts:77-82
- **Grund:** Offen, die Datei ist seit den Merges unverändert. Nachgestellt ohne App: ecs list ohne Token ergibt JSON und Exit 0, mit Token leere Standardausgabe und Exit 5. In jedem Minimap-Terminal ist das Token gesetzt, Skripte brechen dort ohne Zutun. Der Kopf der Datei verlangt für Namen in Skripten von Nutzern einen Eintrag; Abweichung 11 nennt still geändertes Verhalten.
- **Vorschlag:** Eintrag ergänzen: neue Operationen mit ihrer Fassung, Verhalten der vier Verben mit Token, Exitcodes und Ausgabeform, Weg für Skripte. Zusammen mit ECS-1 schreiben, damit er den endgültigen Stand nennt.

### ECS-4 · P2 · hält nicht auf: docs/architecture.md ist nicht nachgeführt: Projektintegration „später“, Katalog mit „3 Operationen“

- **Stelle:** docs/architecture.md:253, :195, :197
- **Grund:** Zeile 253 sagt, die API habe keinen Dateizugriff und die Projektintegration komme noch; Zeile 447 beschreibt sie als vorhanden. Neu dazu gefunden: Die Ist-Spalte der Zielarchitektur (195 und 197) zählt drei Operationen, der Katalog hat sieben, nach dem Holen von main elf.
- **Vorschlag:** Alle drei Stellen beim Holen von main nachführen und die Zahl möglichst durch einen Verweis auf AGENT_OPERATIONS ersetzen, damit sie nicht je Paket veraltet.

### ECS-3 · P2 · hält nicht auf: ecs.list und ecs.simulate gelten als „ohne App möglich“, antworten aber app-not-running

- **Stelle:** src/shared/agent-api/operations/ecs.ts (needsApp: false); docs/howto/ecs-cli-mcp.md, Tabelle „Ohne App möglich“
- **Grund:** Offen, nachgestellt: ecs simulate --top 95 --second null --keyed ohne App ergibt Exit 5. Die Eigenschaft im Katalog beschreibt nur, was später möglich ist; die Tabelle sagt „ja“.
- **Vorschlag:** Die Spalte auf den Ist-Stand bringen. local erst setzen, wenn entschieden ist, ob eine Antwort ohne App am Tor vorbei erlaubt ist.
- **Frage an den Nutzer:** Dürfen reine Rechenoperationen ohne laufende App im Programm selbst antworten? Empfehlung: vorerst nein, weil A3 keine solche Ausnahme nennt; die Doku sagt dann „heute nein“.

### ECS-5 · P2 · hält nicht auf: Ein präpariertes Produktmodell unter 1 MB blockiert den Hauptprozess für Sekunden

- **Stelle:** src/shared/studio/ecs-objects.ts:78; src/main/studio/ecs-model.ts:25-38
- **Grund:** Offen, der Code ist seit dem Review unverändert (nameIssue läuft je Zeile über alle Zeilen). Nicht neu gemessen. Geerbt und durch 1 MB begrenzt; neu ist, dass ein Agent ab „Sehen“ es auslösen kann.
- **Vorschlag:** Titel einmal je Liste in einer Map zählen, IDs in Set und Map halten, Test mit wachsender Eingabe.

### ECS-6 · P2 · hält nicht auf: ecs.edit kann die Historie des Modells dauerhaft füllen

- **Stelle:** src/main/studio/ecs-model.ts:33-37; src/main/studio/ecs-revisions.ts:11 und :63
- **Grund:** Offen, unverändert. Nicht neu gemessen. Kein Datenverlust, verlangt „Steuern“; danach speichert aber auch der Mensch nichts mehr.
- **Vorschlag:** Für Agenten vor der Grenze einen Rest freihalten oder alte, nicht aktive Revisionen verdichten; in der Beschreibung der Operation ecs_simulate zum Ausprobieren empfehlen.

### ECS-7 · P2 · hält nicht auf: Schreibt ein Agent bei offenem Studio, lässt sich der ungespeicherte Entwurf nur noch verwerfen

- **Stelle:** src/renderer/src/components/studio/model/ProductStudio.vue:87; src/renderer/src/composables/use-product-document.ts:59 und :65
- **Grund:** Offen, die Dateien sind seit dem Review unverändert. Nicht neu nachgestellt. Still überschrieben wird nichts.
- **Vorschlag:** Bei conflict den neuen Stand als Basis nehmen und den Entwurf behalten, wenn sich nur die Kopie der Regel unterscheidet. Mindestens als Folgeticket zu design-studio/33 anlegen.

**Nicht geprüft:**

- Der zusammengeführte Stand mit origin/main: nur Konflikte und Fassung gelesen, nicht gebaut oder getestet.
- Volle Typprüfung, ganzes ESLint, quality:static, quality:change und Build mit Budget; fallow lief nur für Grenzen und Zyklen in einer Kopie des Commits.
- Das gebaute Programm minimap gegen eine laufende App; geprüft wurde runMinimapCli im selben Prozess.
- ECS-5, ECS-6 und ECS-7 nicht neu gemessen, nur geprüft, dass der Code unverändert ist.
- Übrige Regeltests unter tests/lint, die das Paket nicht berührt.
- Kriterium 2 von studio-ecs/35 zu Abos: Der Katalog hat noch keine (agenten-zugriff/38 und 42).
- Kein CI-Lauf zu diesem Commit gelesen.
