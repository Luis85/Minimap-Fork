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

- [ ] Mit dem Profil der App bietet der Server jeden Weg, jede Antwort und jeden Auftrag an, den die App anbietet, mit denselben Rechten des Geräts. Eine zweite Erlaubnisliste gibt es nicht mehr.
  - Prüfung: critical · Ein Vertragstest läuft für App und Server mit denselben Fällen; ein neuer Weg, der nur in einem von beiden geht, macht ihn rot · standard
- [ ] App und Server benutzen dieselbe Adresse, denselben Gerätebestand und dasselbe Zertifikat. Ein mit der App gekoppeltes Handy arbeitet am Server ohne neue Kopplung weiter, mit seinen Vorgaben.
  - Prüfung: critical · Wechsel App, Server, App mit einem gekoppelten Gerät · Nutzer
- [ ] Läuft schon einer von beiden mit diesem Profil, beginnt der andere nicht und sagt, warum.
  - Prüfung: critical · Test in beiden Richtungen · standard
- [ ] Die Handyseite unterscheidet nicht mehr nach `served`. Was wirklich ein Fenster braucht, ist einzeln benannt, begründet und sagt es am Handy.
  - Prüfung: critical · Suche im Code, Liste in diesem Ticket · review
- [ ] Am Schild steht im Eingabefeld kein Wort, wenn „Alles erlauben“ die Vorgabe des Geräts ist, am Server wie in der App.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Rechte eines Geräts gibt weiter nur ein Mensch am Rechner. Am Handy ist jedes Recht einzeln entziehbar, und der Entzug wirkt sofort.
  - Prüfung: critical · Vertragstest · standard
- [ ] Ein Server mit eigenem Profil (`--probe`) behält Adresse und Geräte für sich.
  - Prüfung: critical · vorhandene Tests zu 147
- [ ] E329, `cli-server.md` und die Anleitung nennen den einen Weg.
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
