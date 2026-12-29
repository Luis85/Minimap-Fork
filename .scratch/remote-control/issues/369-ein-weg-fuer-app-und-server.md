# 369: Remote Control hat einen Weg: Was die App kann, kann der Server

**What to build:** Am Handy ist nicht zu merken, ob am Rechner die App oder der Server ohne Fenster läuft. Beide nutzen denselben Code, dieselbe Adresse, dieselben Geräte und bieten dasselbe an.

**Type:** task

**Status:** ready-for-agent

Enthält: 365 (Wecken), 368 (Erlaubnisse) · Verwandt: 145 bis 147 (Server), 283 (Wort nur, wenn etwas abweicht), 366 (Server als Dienst)

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Entscheidung

Der Nutzer am 29.12.2026: „ich möchte das gleiche ux im server remote control wie auch im app remote control, im app gibts kein label am all approved shield button. Ich will hier keine 2 wege gehen, was die app kann kann der server“

Das ersetzt die Erlaubnisliste für den Server (146) und den zweiten Teil von E329.

## Befund

**Belegt** (gelesen auf `174f833a41`), worin sich beide heute unterscheiden:

1. **Eigene Erlaubnisliste** (`served-ways.ts`, `ways.json`). Alles, was dort nicht steht, fehlt: Inbox, Agenten, Berichte, Verknüpfungen, Suche beim Erwähnen, Entwurf eines Pull Requests aus einem Chat, Archivieren, „Für diesen Chat erlauben“ und weitere Aufträge.
2. **Quellen abgeschaltet** (`served.ts`): Wecken, Pflege der Draft-PRs, zuletzt geöffnete Projekte, Projekt öffnen, Bedienen eines Terminals.
3. **Eigene Adresse, eigene Geräte, eigenes Zertifikat** (Port 47832 statt 47831). Das Handy sieht einen fremden Rechner: neu koppeln, und alles, was es sich merkt, ist leer.
4. **Die Handyseite fragt nach `served`:** Projekte und Einstellungen, Gelesen-Stand und Benachrichtigungen verhalten sich anders.
5. **Kopf der Agenten-API** (`headless` in `phases/windows.ts`): Zweige, Berichte und Verknüpfungen aus einem Chat.

**Das Wort am Schild** folgt aus 3: Es steht da, wenn die Berechtigung des Chats von der Vorgabe des Geräts abweicht (`ComposeDock.vue`, `differs`). Die Vorgabe liegt je Adresse im Handy; an der neuen gilt „Vorher fragen“.

Der Grund für die Trennung war ein Server neben der laufenden App. Beide dürfen dasselbe Profil aber ohnehin nicht zugleich benutzen.

## Abnahmekriterien

- [x] Je Kern gibt es genau eine Freigabe, und App wie CLI schalten dieselbe ein. Die CLI ist nur ein zweiter Bedienort (Terminal statt Fenster).
  - Prüfung: critical · Test: `serve --remote`, dann ein Fenster am selben Kern; es zeigt dieselbe laufende Freigabe, ein zweiter Listener entsteht nicht · standard
- [x] Die Freigabe läuft, solange sie in der App eingeschaltet ist oder ein `serve --remote` offen ist. Fällt nur einer der beiden Gründe weg, reißt keine Verbindung ab. Ausdrückliches Ausschalten beendet sie an beiden Orten sofort.
  - Prüfung: critical · Je Reihenfolge ein Test mit verbundenem Gerät: App zuerst, Terminal zuerst, Terminal allein, Aus an jedem Ort, Absturz des Terminals; der gespeicherte Schalter der App bleibt dabei, wie er war · standard
- [ ] Der Wechsel App, Server, App überrascht nicht: Adresse, Kopplung, Rechte, Vorgaben des Geräts, Projekte, Chats samt Gelesen-Stand, Weckungen und Aufträge an den Agenten bleiben gleich. Was sich unterscheiden muss, steht mit Grund in der Anleitung.
  - Prüfung: critical · Vertragstest für beide Starter und ein Durchlauf mit dem iPhone · Nutzer
- [x] Mit dem Profil der App bietet der Server jeden Weg, jede Antwort und jeden Auftrag an, den die App anbietet, mit denselben Rechten des Geräts. Eine zweite Erlaubnisliste gibt es nicht mehr.
  - Prüfung: critical · Ein Vertragstest läuft für App und Server mit denselben Fällen; ein neuer Weg, der nur in einem von beiden geht, macht ihn rot · standard
- [ ] App und Server benutzen dieselbe Adresse, denselben Gerätebestand und dasselbe Zertifikat. Ein mit der App gekoppeltes Handy arbeitet am Server ohne neue Kopplung weiter, mit seinen Vorgaben.
  - Prüfung: critical · Wechsel App, Server, App mit einem gekoppelten Gerät · Nutzer
- [x] Läuft schon einer von beiden mit diesem Profil, beginnt der andere nicht und sagt, warum.
  - Prüfung: critical · Test in beiden Richtungen · standard
- [x] Die Handyseite unterscheidet nicht mehr nach `served`. Was wirklich ein Fenster braucht, ist einzeln benannt, begründet und sagt es am Handy.
  - Prüfung: critical · Suche im Code, Liste in diesem Ticket · review
- [ ] Am Schild steht im Eingabefeld kein Wort, wenn „Alles erlauben“ die Vorgabe des Geräts ist, am Server wie in der App.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Rechte eines Geräts gibt weiter nur ein Mensch am Rechner. Am Handy ist jedes Recht einzeln entziehbar, und der Entzug wirkt sofort.
  - Prüfung: critical · Vertragstest · standard
- [x] Ein Server mit eigenem Profil (`--probe`) behält Adresse und Geräte für sich.
  - Prüfung: critical · vorhandene Tests zu 147
- [x] E329, `cli-server.md` und die Anleitung nennen den einen Weg.
  - Prüfung: standard · review
- [ ] Ein am Handy gelesener Chat gilt auch am Server als gelesen, auch nach einem Neustart (FB-141).
  - Prüfung: critical · Vertragstest für App und Server, Komponententest · Nutzer
- [ ] Koppeln und Rechte erteilen kann nur ein Mensch am Rechner, im Fenster oder am interaktiven Terminal, nie ein Agent, Skript, Plugin oder Handy, auch nicht über eine Datei oder Pipe.
  - Prüfung: critical · Test, in dem ein Agent in die Eingabe des Servers schreibt und nichts gewinnt; unabhängige Prüfung · standard

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben. Bitte zuerst grob schätzen und die Teile nennen, die ohne Umbau gehen. Vorschlag für #372: 1, 3 und 4 samt 365 und 368; braucht 2 oder 5 mehr als einen halben Tag, kommt der Rest direkt danach mit 366.
- 29.12.2026, Projektleitung: Bis dahin hilft am Handy: Einstellungen, neue Chats, Berechtigung auf „Alles erlauben“ stellen; danach verschwindet das Wort am Schild. Gelesen im Code, nicht am Gerät geprüft.
- 29.12.2026, Projektleitung: **Rat der Cloud-Factory (Leitung, Produkt, Architekt), dem Nutzer vorzulegen.** Alle drei halten den einen Weg für richtig und raten zu einem eigenen Pull Request nach dem Merge von #372, mit unabhängiger Sicherheitsprüfung. Offene Fragen: (1) Zeigt der Server weiter nur die beim Start gewählten Projekte? Empfehlung ja. (2) Gelten in der App gekoppelte Handys am Server sofort? Empfehlung: einmal am Rechner bestätigen, danach gemeinsamer Bestand. (3) „Alles erlauben“ je Gerät bewusst einschalten, sichtbar und widerrufbar. Bis zur Antwort nicht beginnen.
- 29.12.2026, Projektleitung: **Bedingungen für den Bau,** vom Architekten: Die Liste fällt erst, wenn `ways.json` je Weg nennt, welches Recht er verlangt und dass er in der Projektauswahl bleibt. Codex- und Gemini-Terminals ohne Fenster bleiben bis sessions/76 bis 79 mit Grund gesperrt. Das Ende des Servers beendet nie die Freigabe der App. ADR 0063 braucht einen Nachtrag; den Text schreibt der Architekt nach der Antwort.
- 29.12.2026, Projektleitung: Die Freigaben (368) kommen auf Entscheidung des Nutzers in #372. Für den Rest dieses Tickets steht seine Antwort zum Zeitpunkt und zu den drei Fragen aus.
- 29.12.2026, Projektleitung: 365 kommt auf Entscheidung des Nutzers ebenfalls in #372. Hier bleiben Adresse, Geräte und die übrigen Wege; geplant direkt nach dem Merge.
- 29.12.2026, Projektleitung: **Entscheidung des Nutzers: „wir haben app/server remote control parität vor dem merge“.** Das Ticket kommt ganz in #372. Zu den drei Fragen gilt damit, was die App tut: Projekte wie in der App (die Beschränkung auf die beim Start genannten entfällt), ein Gerätebestand ohne eigene Bestätigung, „Alles erlauben“ mit beiden Rechten des Geräts. Das ist meine Lesart der Vorgabe; dem Nutzer genannt.
- 29.12.2026, Projektleitung: FB-141 (Gelesen-Stand) als Kriterium aufgenommen und in den nächsten Push vorgezogen.
- 29.12.2026, Projektleitung: Kriterium zu den Geräterechten auf Rat von Architekt und Leitung der Cloud aufgenommen. **Gesehen:** Die Pipe `server.fifo` gehört zum behelfsmäßigen Start auf dem Rechner des Nutzers, nicht zum Produkt; der Server liest dort sein Terminal. Ob das Produkt eine Eingabe annimmt, die kein Mensch am Terminal ist, ist zu prüfen. Der Text für den Nachtrag zu ADR 0063 liegt im Kanal (`20261228T234152-architekt-…`); der Nutzer nimmt ihn an, bevor er in #372 kommt.
- 29.12.2026, Projektleitung: **Vom Nutzer ausdrücklich bestätigt („accepted“),** nachdem ihm der Rat zu engeren Regeln genannt war: ein Gerätebestand ohne weitere Bestätigung; zuletzt geöffnete Projekte am Server sichtbar und vom Handy zu öffnen.
- 29.12.2026, Umsetzung: **Zur Eingabe des Servers, im Code geprüft:** `serve --remote` nimmt keine Pipe an. Hängen Ein- und Ausgabe nicht an einem Terminal, oder liegt das Token einer Minimap-Session in der Umgebung, endet der Befehl mit `no-terminal` oder `session-token`, bevor etwas startet (`minimap-serve-host.ts`, `own-command.ts`; Tests in `minimap-serve.remote.test.ts`). **Was das nicht verhindert:** `script` stellt ein nachgemachtes Terminal davor, und der Server kann es nicht von einem echten unterscheiden. Beim heutigen Start des Nutzers kann darum jedes Programm unter seinem Konto, auch ein Agent mit Befehlsrechten, über `server.fifo` ein Gerät koppeln oder ihm Rechte geben. Im Produkt lässt sich das am Terminal nicht schließen; dafür braucht es eine Bestätigung außerhalb davon. Vorschlag: im behelfsmäßigen Start die Pipe weglassen und den Server in einem Fenster laufen lassen, das der Nutzer selbst bedient.
- 29.12.2026, Projektleitung: **Kontrolle im Auftrag des Nutzers:** „App oder CLI starten Server. Beide ermöglichen und machen das gleiche. Es darf für den Nutzer keine Überraschungen geben wenn er von App auf Headless wechselt“. Gelesen auf `fe9bbcf814`, nichts ausgeführt. **Es sind noch zwei Wege, und 365 und 368 ändern daran nichts Grundsätzliches:** `ipc/routes/native.ts:55-59` baut im selben Kern die Freigabe der App (`remoteShares`) und bietet daneben `serveShare` an, mit eigenem Port, Bestand und Zertifikat. `wakers.ts` regelt nur, welche der beiden weckt.
- 29.12.2026, Projektleitung: **Den einen Weg gibt es schon.** `sharesAtStart: !serve?.remote` (`phases/surface.ts:198`) schaltet die Freigabe der App nur bei `serve --remote` ab. Ein einfaches `minimap serve` startet sie nach dem Code, wenn „mit der App starten“ an ist, mit Port 47831 und den Geräten der App. **Zielbild:** `serve --remote` schaltet genau diese Freigabe ein, und das Terminal bedient sie über denselben `DeviceAdmin`. Dann entfallen `serveShare` als eigene Freigabe, `served.ts`, `served-ways.ts`, `served-pairing.ts` mit `eitherStock`, `wakers.ts`, `SERVED_PORT`, der Kopf `X-Minimap-Served` und die Abfragen nach `served` am Handy.
- 29.12.2026, Projektleitung: **Berichtigung zu Befund 5:** `headless` in `phases/windows.ts` meint den Autopiloten ohne Fenster (`HeadlessRun`), nicht den Server. Zweige, Berichte und Verknüpfungen aus einem Chat hängen am Server an etwas anderem; bitte je Operation im Vertragstest belegen. **Berichtigung zum Kriterium „beginnt der andere nicht“:** Startet die App neben einem Server, zeigt derselbe Kern ein Fenster, sofern er eine Anzeige hat. Das ist richtig so und kein zweiter Start; die laufende Freigabe bleibt dabei dieselbe. Umgekehrt lehnt `serve --remote` neben der laufenden App heute mit `core-running` ab; das genügt, wenn die Meldung sagt, dass Remote Control in der App eingeschaltet wird.
- 29.12.2026, Projektleitung: **Regel zum Ende der Freigabe,** Vorschlag von Leitung und Architekt der Cloud, von mir übernommen: Gründe statt Besitzer. Der Schalter der App ist gespeichert, `serve --remote` gilt nur, solange das Terminal lebt, und ändert den Schalter nicht. Fenster und Terminal zeigen, dass die Freigabe läuft und wer sie eingeschaltet hat. Strg+C sagt vorher in einem Satz, wenn danach niemand mehr Rückfragen beantworten kann. Nach „Aus“ bleibt das Terminal offen und bietet das Einschalten an. Die neue Fassung für ADR 0063 liegt im Kanal (`20261229T001724-architekt-…`) und ersetzt die frühere; der Nutzer nimmt sie mit der Abnahme an.
- 29.12.2026, Projektleitung: **Offen:** Der Architekt schreibt, der Schalter der App schalte bei einem normalen `minimap serve` nichts ein. Nach dem Code tut er es, wenn der Autostart an ist. ADR 0063 verbietet dort nur, Geräte zu verwalten, und lässt den Aufruf sonst unverändert. Bitte mit einem Test belegen, was heute geschieht, und es so lassen; es entspricht der Vorgabe des Nutzers.
- 29.12.2026, Projektleitung: Der Architekt stimmt zu: Ein normales `minimap serve` startet die Freigabe, wenn der Schalter der App an ist. Seine Bitte, übernommen: Beim Start sagt eine Zeile, dass Remote Control an ist, woher das kommt und wie man es ausschaltet.
- 29.12.2026, Projektleitung: **Bitte vorziehen: Berichte und Entwürfe lesen.** `GET /pages`, `/page/` und `/page-ticket/` sind am Server gesperrt (`ways.json`, `refused`). Der Nutzer arbeitet nur noch dort und kann darum keinen Entwurf und keinen Fortschrittsbericht mehr am Handy öffnen; 374 wartet darauf. Nach dem Weg der App, mit dem Recht je Weg in `ways.json`.
- 29.12.2026, Umsetzung: Berichte und Entwürfe vorgezogen: `GET /pages`, `/page/` und `/page-ticket/` gehen am Server, nur lesend und nur für die gewählten Projekte. Die Rechte stehen in `ways.json`; `POST /pages` bleibt gesperrt. Kommt mit dem nächsten Push.
- 29.12.2026, Projektleitung: `serve --remote` ohne `--folder` öffnet die zuletzt offenen Projekte; gibt es keine, startet der Server trotzdem, und das Handy öffnet ein zuletzt benutztes. So macht es die App auch.
- 29.12.2026, Projektleitung: **Hinweise des Architekten mit Blick auf 376,** übernommen: Die Gründe der Freigabe sind eine erweiterbare Menge. Die Freigabe gehört dem Kern, kein Fenster und kein Terminal besitzt sie. Sie lässt sich zur Laufzeit einschalten, nicht nur beim Start. Koppeln und Rechte laufen über den einen `DeviceAdmin`, ohne Ersatz-Eingabe über Datei oder Pipe. Nicht vorziehen: Beenden, Dienst und Übergabe.
- 29.12.2026, Projektleitung: Aus der Sicherheitsprüfung: Am Server kann das Handy dem Wecken zustimmen, es aber nicht beenden. Beenden muss dort gehen. 369 bekommt danach eine eigene Sicherheitsprüfung.
- 29.12.2026, Umsetzung: **Gebaut, noch nicht gepusht** (Zweig `halt/372-einweg`; geht hinaus, sobald die CI zu `811857b4c6` grün ist). Belege je Kriterium:
  - **Eine Freigabe, Gründe, Ausschalten:** `serve-share.test.ts` (App zuerst, Terminal zuerst, Terminal allein, Aus an jedem Ort, Ende des Terminals, gleichzeitiger Beginn), `serve-remote.test.ts`, `serve-core.remote.test.ts`.
  - **Dieselben Wege:** `same-ways.test.ts` schickt jeden Auftrag an App und Server und vergleicht die Antworten; `server-contract.test.ts` macht einen Weg ohne Recht in `ways.json` rot.
  - **Läuft schon einer:** `minimap-serve.remote.test.ts` (`core-running` mit dem Hinweis auf die App). In der anderen Richtung zeigt derselbe Kern ein Fenster mit derselben Freigabe.
  - **Rechte:** `serve-share.test.ts` (ein Handy ändert weder Geräte noch Rechte), `server-allowances.test.ts` (Entzug wirkt sofort), `minimap-serve.remote.test.ts` (umgeleitete Eingabe oder Ausgabe und das Token einer Minimap-Session: kein Start). **Grenze:** Ein Programm unter demselben Benutzer kann ein Terminal nachbilden. Das steht in ADR 0063 und kommt mit 366.
  - **Eigenes Profil:** `probe-place.test.ts`.
- 29.12.2026, Umsetzung: **Was wirklich ein Fenster braucht,** vollständige Liste: Sessions im Terminal bedienen, auch die von Codex und Gemini. Ohne Fenster sind sie am Handy lesbar, das Eingabefeld ist gesperrt und nennt den Grund. Die Abfrage nach `served` und der Kopf `X-Minimap-Served` sind weg.
- 29.12.2026, Umsetzung: **Eigene Sicherheitsprüfung** (unabhängiger Durchgang, nur lesend): nichts Kritisches, sechs mittlere Funde. Fünf sind behoben (`33b18c7e12`). Der sechste ist die Frage an die Projektleitung in `umsetzung.md`: „Fortsetzen“ schickt auch die wartende Nachricht eines anderen Geräts ab, wenn deren Absender das Recht hat.
- 29.12.2026, Umsetzung: **Offen für den Nutzer am iPhone,** gebaut und durch Tests gedeckt: Wechsel App, Server, App; das Wort am Schild; der Gelesen-Stand nach einem Neustart.
- 29.12.2026, Projektleitung: **Ergebnis der Sicherheitsprüfung der Cloud auf `bfee65d916`,** Wortlaut im Kanal: `20261229T040428-leitung-…`, `20261229T035817-architekt-…`, `20261229T040612-architekt-…`. Zu erledigen vor der Freigabe:
  - **P2, Schutz nur in der CLI:** Pipe und Session-Token prüft nur `minimap-cli.ts`. Wer das Programm der App selbst mit `serve --serve-remote --serve-pair` über Pipes startet, kann ein Gerät koppeln und ihm Rechte geben, dauerhaft auch in der App. Der Kern soll `--serve-remote` selbst ablehnen, wenn das Token einer Minimap-Session in seiner Umgebung liegt, mit Test. Das hält irrende Agenten auf, keinen Angreifer. Das Kriterium „nie ein Agent, Skript … auch nicht über eine Datei oder Pipe“ ist bis dahin **nicht erfüllt**; Haken bitte zurücknehmen und die Grenze nennen. Den direkten Start in 366 aufnehmen.
  - **P3, fremde Ordner:** Öffnet ein Client-Token am Server einen Ordner, sehen ihn alle gekoppelten Geräte (`visible-sessions.ts`, `environments()`). Ausschließen; der Nutzer hat nur zuletzt geöffnete Projekte freigegeben.
  - **P3, `ways.json:17`:** „remote.input (order)“ steht auf `paired`, der Code verlangt `control`. Richtigstellen und im Test gegen die Regeln in `device-admission.ts` prüfen.
  - **P3, verlorener Test:** Ein Terminal am Server ohne Fenster ist nur lesbar. Wieder aufnehmen.
  - **ADR 0063 und `docs/remote-control.md`:** Wortlaut des Architekten für die Grenze und den Entzug übernehmen. Endet das Terminal, läuft die Freigabe nur weiter, solange der Kern läuft; ohne Fenster endet er, sobald nichts mehr arbeitet (ADR 0059, bis 376). Alte Sätze und Statuszeile als teilweise ersetzt kennzeichnen. „Schalter in der App“ vom Haken „Beim Start aktivieren“ unterscheiden.
  - **Beleg für die Cloud:** `terminalDeviceAdmin` (`paired-devices.ts`) geht am Tor vorbei; zeigen, dass Journal und Entzug dort gleich wirken.
  - **Entzug eines Rechts:** bleibt wie in 368. Bereits gegebene Erlaubnisse gelten weiter, Minimap nennt die Chats sofort und bietet das Zurücknehmen an. **Beim Entfernen eines Geräts** ist offen, ob seine Erlaubnisse gleich mit enden; die Frage liegt beim Nutzer.
- 29.12.2026, Umsetzung: **Funde der Cloud auf `bfee65d916`, behoben in `888e2f6b2e`** (nur der Unterschied zu `9f78c18ac0` ist neu):
  - **P2:** Der Kern prüft jetzt selbst. Liegt das Token einer Minimap-Session in seiner Umgebung, öffnet er mit `--serve-remote` keinen Ordner, gibt nichts frei, führt keinen Auftrag aus und endet mit `session-token` (`serve-core.ts`, `serve-start.ts`; Tests in `serve-core.remote-end.test.ts`, `serve-core.remote.test.ts`). **Die Grenze:** Ein Programm, das das Token aus der Umgebung nimmt, kommt weiter durch, ebenso ein nachgemachtes Terminal oder ein Eingriff in die Profildateien. Darum ist der Haken oben zurückgenommen; ganz erfüllen kann ihn erst 366.
  - **P3, fremde Ordner:** Was nur ein Client-Token öffnete, sehen die Handys nicht mehr als offenes Projekt und können dort nichts beginnen. Öffnet ihn danach ein Mensch oder ein Handy aus den zuletzt geöffneten, gilt er wie jeder andere. Entschieden wird am wirklich geöffneten Ordner, nicht am genannten Pfad (`open-environment.ts`, `chosenEnvironments`). Laufende Sessions dort bleiben lesbar wie die jedes anderen geschlossenen Projekts.
  - **P3, `ways.json`:** „remote.input (order)“ steht auf `control`, und `POST /prompt` nennt das Recht am Terminal eigens. `ways.test.ts` fragt jetzt für jede Operation der Liste das echte Tor mit allen vier Rechtekombinationen.
  - **P3, verlorener Test:** Das Terminal am Server ohne Fenster, das nur lesbar ist, wird in `same-ways.test.ts` wieder geprüft.
  - **`terminalDeviceAdmin`:** Belegt in `terminal-device-admin.test.ts`: dieselben Schritte am Fenster (über das Tor) und am Terminal ergeben dieselben Antworten, dieselben Zeilen im Journal und sofort denselben Entzug, auch wenn die Platte voll ist. Offene Verbindungen und wartende Nachrichten hören auf dieselbe Meldung.
  - **ADR 0063 und Anleitung:** Wortlaut des Architekten übernommen (Grenze, Entzug, Ende des Kerns ohne Fenster, Haken und Schalter); die alten Sätze sind als teilweise ersetzt gekennzeichnet.
  - **Entfernen eines Geräts:** nicht geändert, die Antwort des Nutzers steht aus.
- 29.12.2026, Projektleitung: **Cloud: aus Sicherheitssicht merge-reif** auf `888e2f6b2e` (Kopf `3138b231e3`, gleicher Code, volle CI grün). Offen ist die Annahme der Grenze aus dem P2 durch den Nutzer. Folgeauftrag, Antwort, Fortsetzen, Wecken und Unterbrechen sind in Ordnern eines Client-Tokens nachweislich abgelehnt. **Berichtigung:** „gibt nichts frei“ stimmt nicht ganz: Ist der Autostart gewählt, läuft die Freigabe der App auch beim abgelehnten Start kurz, bis der Kern endet; niemand wird gekoppelt. Steht in 398.
- 29.12.2026, Projektleitung: **Entscheidungen des Nutzers,** gegeben im Chat der Leitung der Cloud und von ihr gemeldet: Die Grenze aus dem P2 nimmt er bis 0.1.0 an („ja“). Beim Entfernen eines Geräts bleiben dessen Erlaubnisse bestehen („bleiben bestehen“); Minimap nennt die Chats und bietet das Zurücknehmen an. Am Code ändert sich nichts. ADR 0063 nimmt er mit #372 an.
- 29.12.2026, Umsetzung: Nach dem Wechsel des Ports von 47832 auf 47831 zeigte das iPhone des Nutzers nur „Disconnected“, bis er die Website-Daten in Safari gelöscht hatte (Anleitung, `docs/remote-control.md`); ob das die Ursache war, ist nicht belegt. App und Server nutzen sonst denselben Port.
- 29.12.2026, Projektleitung: Rückmeldung des Nutzers am iPhone mit `c2d9553dcd`: „archivieren klappt“ (FB-147).
- 29.12.2026, Projektleitung: Rückmeldung des Nutzers am iPhone mit `c2d9553dcd` zum Gelesen-Stand: „gelesen passt“ (FB-141).
