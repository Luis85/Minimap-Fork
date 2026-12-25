# Freigabe: Sichere Türen

Geprüfter Commit: `683a70344` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteil:** Produkt nicht frei · UX frei · Architektur frei. Das Paket ist **nicht frei**.

## Produkt: nicht frei

Das Paket ist als Produkt stimmig: zurückhaltend, ohne neue Starts oder Kosten, mit verträglichen Daten und ehrlichen Texten. Die sechs Befunde aus sichere-tueren.md sind an diesem Commit behoben, KOPPLUNG-N2 (P2) ist noch offen und hält nicht auf. Es hält nur ein fehlender Beleg auf: Der Endpunkt lief mit dieser Änderung noch nie auf einem Rechner mit `::1`, obwohl dort das Problem von mcp-server/18 liegt und er dort jetzt anders startet; ein Linux-Lauf im Fork genügt.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Paket das Problem aus dem Plan (A11, E119, E149, E196) | nein | Kopplung und Ollama ja: 87 Tests in 11 Dateien grün (remote-control, shares, ollama, guard, endpoint, RemoteControl); src/main/ipc/routes/ollama.ts prüft die Umgebung vor dem Prompt. mcp-server/18 ist für `::1` nicht belegt: In loopback.platform.test.ts sind die 3 Fälle mit `::1` übersprungen („der Rechner kennt ::1 nicht“). Eigene Probe mit 127.0.0.2 statt ::1 und dem echten Bind: beide Adressen bedient, fremder Bind EADDRINUSE, fremder Halter ergibt port-in-use, erste Adresse wieder frei. Das zeigt den Ablauf, nicht das Verhalten von IPv6. |
| 2. Für sich nutzbar, auch ohne spätere Meilensteine | ja | Alle drei Tickets ändern ausgelieferte Funktionen (src/main/adapters/mcp-http/http-host.ts, src/main/adapters/remote-control/identity.ts, src/main/ipc/routes/ollama.ts) und brauchen weder Katalog noch Tor. Die Lücke bis zum Journal (agenten-zugriff/59) steht im Kommentar zu Ticket 58 und in docs/remote-control.md:21. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen (keine Hooks, keine fremde Konfiguration) | ja | Die Diffs der fünf Merges berühren keine Hooks und keine Konfiguration von Werkzeugen. Die eigenen Einträge nennen weiter 127.0.0.1: src/main/mcp-endpoint/project/mcp-json.ts:42 und codex-toml.ts:35. |
| 4. Vorsichtig mit laufender Arbeit (A24) | ja | Kein Schreibweg in eine Session ist geändert. Ein Entzug beendet den offenen Strom und einen laufenden Start sofort (starts.test.ts, zwei Fälle grün). Die Verbindungsgrenze schließt nur neue Verbindungen (sender-limit.ts). Scheitert der Bind auf `::1`, beendet http-host.ts die schon begonnenen Sitzungen. |
| 5. Ruhig: nichts drängt sich auf, keine unerwarteten Kosten oder Starts | ja | Der Endpunkt startet nur auf Klick oder mit „Mit der App starten“ (src/main/mcp-endpoint/endpoint.ts, autoStart); ein belegter Port ergibt einen Hinweis je Start. Der Timer der Einladung hält die App nicht offen (invitation.ts, unref). Kein Aufruf an ein Modell kommt dazu. Remote Control meldet nur im geöffneten Dialog. |
| 6. Status auch als Wort | ja | src/shared/i18n/de/mcp-server.ts: „läuft auf Port …“, „Port belegt“, „fehlgeschlagen“. src/shared/i18n/de/remote.ts:66: „Getrennt, aber nicht gespeichert: Der Entzug gilt nur bis zum Neustart von Minimap.“ RemoteControl.vue zeigt den Text als role=alert mit „Erneut versuchen“, auf Deutsch und Englisch. |
| 7. Brechende Änderungen in docs/breaking-changes.md | ja | docs/breaking-changes.md:244 und :252 nennen `::1`, den zusätzlichen Host, die neue Startbedingung und den Weg für bestehende Nutzer samt `.codex/config.toml`. ADR 0024:99 trägt den Vermerk „Überholt“. Kopplungsdatei und Rückgabetyp von ollama.prompt bleiben gleich. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | ja | In allen drei Tickets ist kein Kriterium abgehakt. mcp-server/18 nennt im Kommentar, dass Linux mit IPv6, macOS und Windows nicht gemessen sind; baubericht.md:41 ebenso. agenten-zugriff/58 und docs/remote-control.md:21 nennen den Neustart nach einem ungespeicherten Entzug. Unschärfe: siehe Befund zu KOPPLUNG-N2 (Folge für docs/remote-control.md:22 und abweichende Nummer). |
| 9. Daten bestehender Nutzer vorwärts und rückwärts verträglich | ja | Das Schema der Kopplungsdatei in identity.ts ist gegenüber dem Stand vor 0a79d25c8 unverändert, eine ältere Fassung liest die Datei also weiter. Test „behält Geräte aus einer Datei im bisherigen Format gekoppelt“ grün. Gekürzt wird nur ein Ablauf über 90 Tagen, den Koppeln nie setzt (hardening.test.ts). Der Port ab Werk bleibt. |

### REL-26 · P1 · hält auf: Der neue Start des MCP-Endpunkts ist auf keinem Rechner mit `::1` gelaufen

- **Stelle:** tests/unit/main/mcp-endpoint/loopback.platform.test.ts (3 übersprungene Fälle); src/main/adapters/mcp-http/loopback.ts, listenOnLoopback; mcp-server/18, Kriterien 1, 2 und 4
- **Grund:** Fast jeder Rechner der Nutzer kennt `::1`, und genau dort startet der Endpunkt jetzt anders: Scheitert der zweite Bind, startet er gar nicht. Ein Fehler nähme bestehenden Nutzern den laufenden MCP-Endpunkt. Hier bestätigt: Ein Bind auf `::1` ergibt EAFNOSUPPORT, die drei Fälle sind übersprungen. Der letzte Lauf im Fork (652613ca4, 25.12., 10:22 UTC) enthält den Merge 001901ddd nach meiner Abfrage nicht. Kriterium 1 und 2 sind als critical eingestuft und verlangen `[::1]` ausdrücklich. Einen Fehler im Code habe ich nicht gefunden.
- **Vorschlag:** Diesen Commit zuerst auf den Prüfstand im Fork geben und im Linux-Lauf zeigen, dass die drei Fälle mit `::1` grün und nicht übersprungen sind; den Lauf im Ticket nennen. Windows und macOS (Kriterium 4) bleiben bis zum Lauf mit `alle-systeme` offen und nicht abgehakt.

### KOPPLUNG-N2 · P2 · hält nicht auf: Anfragen ohne Code verdrängen bei offener Einladung das ganze App-Protokoll

- **Stelle:** src/main/adapters/remote-control/identity.ts, exchange() (`no-code`, `full`); pairing-log.ts, failed(); src/main/diagnostics/logger.ts, append()
- **Grund:** Noch offen, selbst nachgestellt: 16 800 Anfragen ohne Code ergeben 16 800 Zeilen mit rund 2,1 MB, und die Einladung bleibt offen. Das Protokoll hält zwei Dateien zu je 1 MiB. Der Satz in docs/remote-control.md:22, jeder Fehlversuch stehe im Protokoll, gilt dann nicht mehr. Hält nicht auf: Es entsteht kein Zugang, das Fenster ist höchstens 30 Minuten je Einladung und nur im eigenen Netz offen. Der Baubericht und die Review-Datei in diesem Baum nennen einen offenen Befund KOPPLUNG-N1, die Review-Sitzung nennt ihn N2; der Ticketkommentar nennt ihn gar nicht.
- **Vorschlag:** Die Zeilen der Kopplung in eine eigene begrenzte Datei schreiben. Bis dahin die Grenze im Ticket 58 und in docs/remote-control.md nennen und die Nummer des Befunds angleichen.
- **Frage an den Nutzer:** Dürfen Anfragen ohne Code auch bei offener Einladung zusammengefasst werden (eine Zeile je Minute mit Anzahl)? Empfehlung: nein, stattdessen eine eigene Datei; das Kriterium bleibt dann, wie es ist.

### REL-27 · P2 · hält nicht auf: Scheitert das Speichern beim Erteilen eines Rechts, sagt der Dialog „Remote Control ist nicht verfügbar.“

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, change(), catch; src/main/adapters/remote-control/identity.ts, manage()
- **Grund:** Die Freigabe läuft weiter, nur das Recht wurde nicht gegeben. Der Text nennt also den falschen Sachverhalt. Selten und sicher, denn das Gerät bekommt das Recht nicht. Das Verhalten gab es schon vor dem Paket.
- **Vorschlag:** Einen eigenen Grund wie „Recht nicht gespeichert und nicht erteilt“ zurückgeben und als Kriterium in agenten-zugriff/59 aufnehmen.

**Nicht geprüft:**

- Der Endpunkt mit echtem `::1` auf Linux, Windows und macOS: Diese VM hat kein IPv6, und ich fand keinen CI-Lauf, der das Paket enthält.
- Ein echtes Handy am Remote-Control-Server, auch mit Browser und installierter Seite zugleich an der Grenze von 8 Verbindungen.
- Der Dialog in der laufenden App als Bild; geprüft sind Code, Texte und Komponententests.
- Der Systemprompt mit einem laufenden Ollama; geprüft ist die Route mit Ersatzteilen.
- Das Lesen der Kopplungsdatei durch eine ältere ausgelieferte Fassung; verglichen ist nur das Schema im Code.
- Die Wettläufe von Widerruf und Einschalten in großer Zahl; ich stütze mich auf die Nachprüfung der Review-Sitzung und die grünen Tests in pairing-records.test.ts.

## UX: frei

Dialog Remote Control und Einstellungen des MCP-Servers sind in der laufenden App an 683a70344 geprüft: koppeln, Rechte geben und entziehen, Speichern scheitern lassen, Port belegen, schmale Breite, Deutsch und Englisch. Der frühere Befund 4 (falsche Meldung beim ungespeicherten Entzug) ist behoben. Offen sind sechs P2, keiner hält auf: Der erste betrifft nur einen Schreibfehler auf der Platte und fällt zur sicheren Seite, der Rest ist kleiner Schliff oder schon in origin/main.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | ja | Live durchgespielt: aktivieren, QR und Code, zwei Geräte koppeln (POST /pair antwortet 200), Recht geben, Recht entziehen, Gerät entfernen, erneut versuchen (scheitert, dann gelingt), alle entfernen, beenden. Bilder: Bild tueren/05-an-en.png, 08-recht-gegeben.png, 11-geraet-ungespeichert.png, 13-erneut-gelingt.png, 22-erneut-gelingt.png (alle im selben Ordner). MCP-Endpunkt gestartet, belegt, erneut versucht, gestoppt: 33-port-belegt.png, 34-laeuft.png, 38-gestoppt.png. |
| 2. Zustände leer, lädt, Fehler, gesperrt | ja | Leer: 40-de-aus.png. Lädt: Dialogtext "Checking the local network…" direkt nach dem Klick gelesen, Knöpfe währenddessen gesperrt. Fehler Netz: 04-netzfehler.png. Entzug nicht gespeichert: 09-recht-ungespeichert.png, 11-geraet-ungespeichert.png, 20-alle-entfernt-ungespeichert.png. MCP: ungültiger Port 32-port-ungueltig.png, Port belegt 33-port-belegt.png, Portfeld gesperrt bei laufendem Endpunkt 34-laeuft.png. Bilder unter Bild tueren/. Einschränkungen siehe Befunde 1 und 2. |
| 3. Tastatur und Fokus | ja | Maßstab PRODUCT.md:93 (alles mit der Tastatur bedienbar) erfüllt: Enter öffnet, Tab erreicht jeden Knopf, Enter und Leertaste lösen aus, Esc schließt und gibt den Fokus an den Knopf zurück. MCP: Start, Erneut versuchen und Stopp behalten den Fokus (33-port-belegt.png mit Fokusring). Nach einer Aktion im Dialog braucht es erst einen Tab, siehe Befund 3. |
| 4. Schmale Breite | ja | Bild tueren/42-de-schmal-400.png, 44-de-recht-schmal.png, 37-mcp-schmal.png: Dialog bleibt im Fenster, scrollt senkrecht, kein waagrechter Überlauf (scrollWidth gleich clientWidth, 364 bei 400 px Fensterbreite). |
| 5. Hell und dunkel | entfällt | Die App ist immer dunkel: src/main/adapters/electron/app-shell.ts:131 setzt nativeTheme.themeSource = 'dark'. Die Diffs der fünf Merges ändern weder Farben noch Styles. Dunkel geprüft, siehe 43-de-recht.png. |
| 6. Texte Deutsch und Englisch, nur aus dem Katalog | ja | Neue Texte removal-unsaved und right-unsaved stehen in src/shared/i18n/de/remote.ts und src/shared/i18n/en/remote.ts; RemoteControl.vue liest nur t[...]. Live gesehen: 09-recht-ungespeichert.png (Englisch), 43-de-recht.png und 45-de-geraet.png (Deutsch). Das Datumsformat ist älter, siehe Befund 5. |
| 7. Status auch als Wort | ja | Titelleiste zeigt "Freigegeben" beziehungsweise "Sharing" (43-de-recht.png, 05-an-en.png). Der MCP-Zustand steht als Wort: "läuft auf Port 47692", "Port belegt", "gestoppt" (34-laeuft.png, 33-port-belegt.png, 38-gestoppt.png). |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes | entfällt | git diff --stat <merge>^1 <merge> für 001901ddd, 0a79d25c8, d88a20d99, b928615ac und 0ad887390 zeigt keine Datei unter scripts/ und keinen Befehl der CLI. |

### REL-28 · P2 · hält nicht auf: Scheitert das Speichern beim Geben eines Rechts, zeigt der Dialog das Recht als gegeben und meldet "Remote Control ist nicht verfügbar"

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, change() (catch) mit src/renderer/src/components/sessions/RemoteDevices.vue (:checked="phone.control")
- **Grund:** Live nachgestellt mit einem Ordner an der Stelle der Datei: Das Häkchen bleibt auch nach 5 s an, obwohl das Recht nicht gilt; erst nach Schließen und Öffnen ist es aus. Die Meldung nennt den falschen Sachverhalt, die Freigabe läuft weiter. Belege: Bild tueren/14-recht-geben-scheitert.png, 15-recht-geben-scheitert-5s.png, 16-neu-geoeffnet.png. Hält nicht auf: nur bei einem Schreibfehler, das Gerät hat weniger Rechte als angezeigt, und das Verhalten gab es schon vor dem Paket. Die Behebung von Befund 4 deckt nur den Entzug ab.
- **Vorschlag:** Auch für ein gescheitertes Geben einen eigenen Grund zurückgeben ("Recht nicht gegeben: nicht gespeichert") und das Häkchen nach jeder Antwort auf den Stand des Hauptprozesses setzen, etwa über einen Schlüssel, der bei Fehlern wechselt.

### REL-29 · P2 · hält nicht auf: Der Hinweis auf den ungespeicherten Entzug verschwindet mit der nächsten Aktion, obwohl der Entzug weiter ungespeichert ist

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, change(): error und unsaved werden zu Beginn jeder Aktion geleert
- **Grund:** Live: Gerät entfernt, Hinweis steht da; nach "Weiteres Gerät koppeln" oder "Remote Control beenden" sind Hinweis und "Erneut versuchen" weg, die Datei ist unverändert. Endet Minimap dann, gilt das Gerät nach dem Neustart wieder (docs/remote-control.md:21). Belege: Bild tueren/18-nach-weiterem-koppeln.png, 46-de-beendet-ungespeichert.png. Hält nicht auf: Der Nutzer hat den Hinweis einmal gesehen, und das nächste Einschalten holt das Speichern nach.
- **Vorschlag:** Den ungespeicherten Stand vom Hauptprozess mit inspect melden und den Hinweis zeigen, bis gespeichert ist. Alternativ unsaved nur leeren, wenn eine speichernde Aktion gelang.

### REL-30 · P2 · hält nicht auf: Nach jeder Aktion im Dialog fällt der Fokus auf die Seite; Esc wirkt erst nach einem Tab

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue (:disabled="pending", Knopf v-if="unsaved") und NativePopover.vue (keydown.esc nur im Bereich)
- **Grund:** Live: Nach Aktivieren, Entfernen oder "Erneut versuchen" ist document.activeElement der body, Esc lässt den Dialog offen; nach einem Tab ist der Fokus wieder im Dialog und Esc schließt. Alles bleibt bedienbar. Meist schon in origin/main, neu ist es beim Knopf "Erneut versuchen".
- **Vorschlag:** Nach change() den Fokus auf den auslösenden Knopf oder, wenn es ihn nicht mehr gibt, auf den Dialog setzen; statt disabled besser aria-disabled verwenden.

### REL-31 · P2 · hält nicht auf: "Erneut versuchen" klebt ohne Abstand an "Remote Control beenden"

- **Stelle:** src/renderer/src/components/sessions/RemoteControl.vue, Template (neuer Knopf v-if="unsaved")
- **Grund:** Die Rahmen beider Knöpfe berühren sich, auf Deutsch bricht "Schließen" in eine eigene Zeile um. Belege: Bild tueren/43-de-recht.png, 09-recht-ungespeichert.png.
- **Vorschlag:** Die Knöpfe in eine Zeile mit gap: 8px und Umbruch setzen.

### REL-32 · P2 · hält nicht auf: Das Ablaufdatum der Geräte folgt dem System statt der Sprache der App

- **Stelle:** src/renderer/src/components/sessions/RemoteDevices.vue, new Date(phone.until).toLocaleDateString()
- **Grund:** In der deutschen Oberfläche steht "Gültig bis 3/25/2027" (Bild tueren/43-de-recht.png). Vom Paket nicht geändert.
- **Vorschlag:** toLocaleDateString(currentLocale()) aus use-i18n verwenden, wie es die Nachbarkomponenten tun.

### REL-33 · P2 · hält nicht auf: Nach Esc in "Token erneuern" geht der Fokus nicht zum Knopf zurück

- **Stelle:** src/renderer/src/components/mcp-server/McpEndpoint.vue (ModalDialog ohne returnFocus)
- **Grund:** Zweimal live gemessen: Eine Sekunde nach Esc liegt der Fokus auf dem body. ModalDialog.vue:74 schließt den Dialog beim Verschwinden nur mit returnFocus. Vom Paket nicht geändert.
- **Vorschlag:** returnFocus an diesem Dialog setzen.

**Nicht geprüft:**

- Port belegt durch ein fremdes Programm nur auf ::1: Diese VM kennt kein IPv6. Belegt ist die Anzeige über einen fremden Listener auf 127.0.0.1; die Oberfläche unterscheidet beide Adressen nicht.
- Systemprompt einer Ollama-Session in den Session-Details live: Hier läuft kein Ollama. Die Oberfläche ist unverändert, und null blendet den Abschnitt in NativeSystemPrompt.vue aus; tests/unit/main/ipc/routes/ollama.test.ts ist grün (7 Fälle).
- Zugriff mit einem echten Handy im WLAN: Die VM hat keine private Netzadresse. Für die Prüfung täuschte ein Preload eine private Adresse vor und band an 127.0.0.92; der App-Code blieb unverändert.
- KOPPLUNG-N2 (Anfragen ohne Code füllen das Protokoll) ist im Code noch offen (src/main/adapters/remote-control/identity.ts:200), gehört aber nicht zum Gebiet UX und zählt hier nicht mit.
- Fensterverhalten unter Windows und macOS, Ansage durch einen echten Bildschirmleser, 16 gekoppelte Geräte und die Firewall-Meldung unter Windows.

## Architektur: frei

Das Paket hält Schichten, Tor, Leitsätze und die elf Abweichungen ein. Es verlängert keine Ausnahmeliste, schwächt keinen Regeltest ab und kollidiert nicht mit dem App-Rahmen. Die sechs Befunde der ersten Review sind am Commit behoben; offen ist KOPPLUNG-N2 (P2, nachgestellt), neu ein P2 zu veralteten Sätzen in ADR 0054, beide halten nicht auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Leitsätze L1 bis L8 | ja | L1: Endpunkt und Freigabe hängen an keinem Fenster (src/main/remote-control/shares.ts:1-4, src/main/adapters/mcp-http/loopback.ts). L2 bis L4: keine neue fachliche Fähigkeit; die Merges fügen keinen Eintrag im Fenstervertrag und keinen Weg neben dem Tor hinzu (native.remote bekommt nur einen weiteren Grund, src/shared/contract/native.ts:121-126; ollama.prompt bleibt nullable(string)). L5, L6: nicht berührt. L7: Terminals nicht berührt, tests/lint/ein-weg-in-die-terminals.test.ts grün. L8: keine Hooks, keine fremde Konfiguration geändert; Einträge nennen weiter 127.0.0.1 (tests/unit/main/mcp-endpoint/project/*.test.ts grün). |
| 2. A11 (Stufe folgt der Wirkung, ohne Kopplung nur Loopback) | ja | Der MCP-Endpunkt bindet nur 127.0.0.1 und ::1 (loopback.ts:46-62). Der LAN-Server verlangt außer für Handyseite und /pair eine Kopplung (src/main/adapters/remote-control/index.ts, respond()). Falsche Codes: Ende nach fünf (invitation.ts, wrongCode()). Lesen des Systemprompts nur für die eigene Umgebung (src/main/ipc/routes/ollama.ts:30-36 mit find in src/main/sessions/native-sessions.ts:133-138). Tests: 416 grün, 4 übersprungen. `device` als Aufrufer am Tor ist Sache späterer Tickets des Schritts 11 (agenten-zugriff/59 bis 61), nicht dieses Pakets. |
| 2. A24 (ein Schreiber je Session) | ja | Kein Merge des Pakets ändert Reservierung, src/main/sessions oder src/main/terminal (git diff --stat je Merge). tests/lint/ein-weg-in-die-terminals.test.ts: 13 Tests grün, „findet im Hauptprozess heute keinen Verstoß“. |
| 2. ADR 0028 (Zurückhaltung) | ja | Keine Änderung unter src/main/mcp-endpoint/project; mcp-json.test.ts, codex-toml.test.ts und gemini-settings.test.ts grün, die Einträge nennen weiter 127.0.0.1. |
| 2. ADR 0053 (Fernzugriff vom Handy) | ja | Einmalcode mit 30 Minuten und fünf Versuchen (invitation.ts:6-8), 90 Tage und 16 Geräte (identity.ts, LIFETIME_MS, MAX_DEVICES), Entzug wirkt sofort (withdraw()). Eigene Probe mit dem gebündelten Code: 300 Wettläufe forget() gegen pairing(), 0 Rückfälle. |
| 2. ADR 0054 und E196 (beide Loopback-Adressen) | ja | loopback.ts bindet beide exklusiv, meldet port-in-use, gibt 127.0.0.1 wieder frei und läuft nur bei EADDRNOTAVAIL oder EAFNOSUPPORT ohne ::1 weiter; hostAllowed lässt [::1]:<Port> zu (src/shared/mcp/endpoint.ts:70-74). loopback.test.ts 7 grün; loopback.platform.test.ts 4 grün, 3 übersprungen, weil dieser Rechner ::1 nicht kennt. |
| 3.1 Neuer Fenstereintrag ohne Operation | ja | Kein neuer Eintrag: Diffs von src/shared/contract/ollama.ts (Kommentar) und native.ts (weiterer Grund im Ergebnis). |
| 3.2 Gesicht am Tor vorbei | ja | Kein neuer Aufruf eines Handlers. Die Route ollama.prompt und der Handy-Server riefen schon vorher direkt; die Umstellung liegt in kosten/21 und agenten-zugriff/61. Das Paket engt die Route nur ein. |
| 3.3 Schreibend unter control, Kopplung ohne „nur der Mensch“ | ja | Suche nach remote, pairing, kopplung und ollama in src/shared/agent-api: kein Treffer. Kopplung und Rechte bleiben allein im Fenster. |
| 3.4 Zweiter Schreiber in eine Session | ja | Siehe A24. |
| 3.5 Lauf am Harness vorbei, Grenze im Weg der Terminal-Sessions | ja | Kein Lauf und kein Terminal-Code berührt; tests/lint/ein-startdienst.test.ts grün. |
| 3.6 Neues core-Sonderrecht | ja | Kein Merge des Pakets ändert tests/lint/core-glieder-erlaubt.ts; core-glieder.test.ts 37 Tests grün. |
| 3.7 Einstellung an der Schicht vorbei | ja | Keine neue Einstellung. Der Gerätebestand bleibt in ~/.minimap-remote; der Umzug ins Profil ist agenten-zugriff/59 (E149). Strengster Wert: Fristen über 90 Tage werden gekürzt und gespeichert (identity.ts, `behind`). |
| 3.8 electron, Umgebung des Aufrufers, no-window | ja | Kein neuer electron-Import; src/main/app/remote-host.ts importierte es schon und steht in electronExceptions (eslint.config.js:52-60). ollama.prompt prüft die Umgebung des Fensters wie andere Fensterrouten. grenzen.test.ts 61 Tests grün. Kein Katalog-Handler, no-window entfällt. |
| 3.9 Neuer Import des Rahmens | ja | src/renderer/src/components/sessions/RemoteControl.vue bekommt nur einen Typ aus src/shared/remote dazu; kein Store neu. |
| 3.10 Neuer Wert in fester Liste des Rahmens | ja | Keine der Dateien mit CORE_RIBBON_AREAS, simplePages, PageKind, Content oder PluginPaneKind steht in den fünf Merges. |
| 3.11 Still geändertes Verhalten oder Gespeichertes | ja | Gegen origin/main ist nur eine expect-Zeile entfallen: hostAllowed('[::1]:47615') war false (tests/unit/shared/mcp/endpoint.test.ts), von Kriterium 1 aus mcp-server/18 verlangt. Speicherschema der Geräte unverändert. Die neue Startbedingung steht in docs/breaking-changes.md:252. |
| 4. Schichten und Tor | ja | fallow dead-code --boundary-violations mit .fallowrc.jsonc und .fallowrc.main.jsonc (dort auch Kreise): je „No issues found“. ESLint über alle berührten Dateien ohne Meldung. richtungen (46), grenzen (61), luecken-der-regeln (67), kein-zustand-auf-modulebene (16) grün; der Modulzustand `stocks` liegt im Adapter, wo die Regel ihn erlaubt. |
| 5. Ausnahmelisten geschrumpft, kein Regeltest abgeschwächt | ja | Die fünf Merges berühren weder tests/lint noch .fallowrc* noch eslint*. Im ganzen Stand gegen origin/main: core-glieder-erlaubt.ts minus 2, plus 9 Ports (von erweiterungen/63 ausdrücklich verlangt); eslint-suppressions.json minus 1 Datei, Deckel in unterdrueckungen.test.ts 6/7 auf 4/5 gesenkt; electron-Regel von src/main/app/** auf eine Liste einzelner Dateien verengt; .fallowrc* nur neue Zonen für agents-actors-and-personas/71 mit neuen Verbotsproben. |
| 6. Keine Doppelwege | ja | Reihenfolge je Datei über das vorhandene createSerially (identity.ts), ein Bind-Weg für beide Adressen, bindOnce ist entfernt, Host-Prüfung nur in hostAllowed. Der Vergleich in fester Zeit steht je Modul lokal, wie schon vorher in guard.ts und callers-client-tokens.ts. Kein anderes M1-Paket ändert diese Dateien. |
| 7. Zusammenspiel mit dem App-Rahmen (#357) | ja | git merge-tree --write-tree HEAD fork/pr-357/stand (931bd6965): Konflikte nur in docs/architecture.md (Absatz der Regelwerkzeuge) und docs/howto/entwicklungsbefehle.md, beide nicht aus diesem Paket. Von seinen Dateien ändert der Rahmen nur GLOSSARY.md und docs/architecture.md; die Absätze dieses Pakets mergen sauber. |
| 8. docs/architecture.md und ADRs sagen, was gebaut ist | ja | docs/architecture.md:449, ADR 0024:99 (Überholt-Vermerk), docs/breaking-changes.md:244 und 252, GLOSSARY.md:655 und docs/remote-control.md stimmen mit dem Code überein. Die Entscheidung in ADR 0054:44-52 auch; nur ihre Ausgangslage ist veraltet (Befund unten). adr-nummern.test.ts und entscheidungen.test.ts grün. |
| Berührte Regeltests einzeln ausgeführt | ja | npx vitest run --project lint: 14 Dateien mit 532 Tests und 8 Dateien mit 231 Tests, alle grün. |
| Bekannte Befunde 1 bis 6 aus sichere-tueren.md | ja | 1: failed() ohne Drossel und jedes Ende über ended() (pairing-log.ts, invitation.ts). 2: `stocks` und inOrder je Datei, Probe ohne Rückfall. 3: notes.ended('paired') erst nach dem Speichern (identity.ts, exchange()). 4: Gründe removal-unsaved und right-unsaved mit Text und „Erneut versuchen“. 5: ADR 0024:99. 6: breaking-changes.md:244 und 252. |

### KOPPLUNG-N2 (im Umbau-Branch und Baubericht als KOPPLUNG-N1 geführt) · P2 · hält nicht auf: Anfragen ohne Code verdrängen bei offener Einladung das ganze App-Protokoll

- **Stelle:** src/main/adapters/remote-control/pairing-log.ts, failed(); identity.ts, exchange() (`no-code`); src/main/diagnostics/logger.ts, append()
- **Grund:** Am Commit noch offen und nachgestellt: Nach 16 500 Aufrufen von exchange() ohne Code in 0,3 s (ohne Netz) waren eine fremde Zeile und die Zeile `wrong-code` aus main.log und main.previous.log verschwunden, die Einladung blieb offen. Ein ungekoppeltes Gerät im WLAN kann so Spuren und Fehlerzeilen löschen. Hält nicht auf: Es entsteht kein Zugang, falsche Codes bleiben auf fünf begrenzt, der Platz ist begrenzt, und es geht nur, solange eine Einladung offen ist.
- **Vorschlag:** Die Zeilen der Kopplung in eine eigene, begrenzte Datei schreiben; das Kriterium bleibt im Wortlaut erfüllt. Die Kennung in Baubericht und Review-Datei angleichen (N1 oder N2).
- **Frage an den Nutzer:** Sollen die Zeilen der Kopplung in eine eigene Protokolldatei? Empfehlung: ja, als kleines Folgeticket vor M6; für diesen Push hinnehmen.

### REL-34 · P2 · hält nicht auf: ADR 0054 beschreibt den Endpunkt unter „heute“ noch ohne ::1

- **Stelle:** docs/adr/0054-http-auf-loopback-als-gesicht-des-katalogs.md:9, 10 und 16
- **Grund:** Unter „Was der Endpunkt heute schon gegen Browser tut“ steht weiter „Er bindet nur 127.0.0.1“, zwei erlaubte Host-Werte und „Er bindet ::1 nicht“, mit Zeilenverweisen auf die ersetzte Funktion in http-host.ts. Seit mcp-server/18 ist das falsch, und docs/architecture.md:449 verlinkt diese ADR als Beleg für das Gegenteil. Hält nicht auf: Es ist die Ausgangslage einer datierten, noch vorgeschlagenen ADR; ihr Entscheidungsteil (Zeile 44 bis 52) stimmt.
- **Vorschlag:** An Zeile 9, 10 und 16 denselben Überholt-Vermerk setzen wie in ADR 0024:99 („seit mcp-server/18 auch ::1 und [::1]:<Port>“).

**Nicht geprüft:**

- Echte Bindung an ::1 und der Fall eines fremden Prozesses auf [::1]:<Port>: Der Rechner kennt kein IPv6, 3 Fälle in loopback.platform.test.ts sind übersprungen; belegt nur mit Ersatz in loopback.test.ts. Linux mit IPv6, macOS und Windows zeigt erst die CI; nach dem Bauauftrag bleibt dieses Kriterium bis M6 offen.
- Volle Typprüfung, quality:change (Komplexität, CRAP, Duplikate), ganze Testsuite und E2E liefen nicht (geteilte Kerne).
- Die Oberfläche von RemoteControl.vue nicht in der laufenden App angesehen; ihr Komponententest lief im Aufruf mit, erschien aber nicht in der gezeigten Ausgabe.
- Regeltests des Rahmens (rahmen-liste, importeure-der-rahmen-stores) nicht am zusammengeführten Baum ausgeführt; nur Konflikte und Importe verglichen.
- Die Last über echtes TLS im LAN zu KOPPLUNG-N2 nicht gemessen, nur direkt am Adapter.
