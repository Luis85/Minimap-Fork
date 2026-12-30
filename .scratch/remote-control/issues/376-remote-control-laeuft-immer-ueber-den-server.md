# 376: Remote Control läuft immer über den mitgelieferten Server

**What to build:** Der mitgelieferte Server liefert Remote Control aus, nie mehr die App selbst. Die Desktop-App startet und stoppt ihn, lässt sich neben ihm benutzen und ganz beenden, ohne dass am Handy etwas abbricht.

**Type:** task

**Blocked by:** 369 (ein Weg für App und Server)

**Status:** needs-triage

Meldung: FB-142 · Verwandt: 366 (Server als Dienst), 148 (Dauerbetrieb), 377, 378, agenten-zugriff/33 (ein Kern je Profil)

Plan: [Remote Control per CLI](../specs/cli-server.md) · [ADR 0059](../../../docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md)

## Anlass

„ich möchte in der minimap desktop app den headless server für remote control starten können, monitoren, konfigurieren, steuern. Wenn der server gestartet ist möchte ich die elektron app komplett schließen können. Remote Control muss immer über den mitgelieferten server ausgespielt werden. Die Electron App kann ihn starten und stoppen. Der Server ist aber nicht davon abhängig dass die app läuft“ (29.12.2026)

**Nutzen:** Am Handy weiterarbeiten, ohne die App offen zu halten. Am Rechner reicht ein Knopf statt eines Befehls im Terminal, und Remote Control verhält sich immer gleich.

## Vorgaben des Nutzers

1. Remote Control kommt immer vom Server. Eine eigene Freigabe aus der App gibt es nicht mehr.
2. Die App startet und stoppt den Server.
3. Der Server braucht die App nicht. Er läuft weiter, wenn sie beendet wird, und startet auch ohne sie.

## Befund

**Belegt** (gelesen auf `feature/idee-bis-backlog`, 29.12.2026):

- App und Server dürfen ein Profil nicht zugleich benutzen. Nach ADR 0059 gibt es je Profil einen Kern; startet die App bei laufendem Kern, soll derselbe Prozess das Fenster öffnen.
- Unter Linux geht das heute nicht: `host-parts.ts` startet den Kern ohne Anzeige (`ozone-platform=headless`), und so ein Prozess kann kein Fenster zeigen (`app-shell.ts`, `second-start.ts`). Dort schließen sich App und Server aus.
- ADR 0024 hat einen eigenen Kern-Prozess und einen Daemon verworfen, mit Wiedervorlage auf ausdrücklichen Wunsch des Nutzers. ADR 0059 kennt nur einen Kern, der im Vordergrund in einem Terminal läuft.

**Folgerung:** Der Wunsch berührt beide ADRs. Vor dem Bau braucht es eine Entscheidung und einen Nachtrag.

## Zu entscheiden (Architektur)

- **a) Ein Kern, Fenster kommen und gehen (Vorschlag für den ersten Schritt).** Der Server ist der eine Kern; die App öffnet ihr Fenster in ihm. „App beenden“ schließt Fenster und Tray, der Kern bleibt. Wo es eine Anzeige gibt, darf er dafür nicht ohne sie starten. Bleibt nah an ADR 0059. Nachteil: Ein Absturz oder Update des Kerns trifft Fenster und Handy zugleich.
- **b) Zwei Prozesse, die App als Client des Servers.** Sauber getrennt, auch beim Aktualisieren. Verlangt, dass alles, was das Fenster heute direkt im Kern tut, über eine Verbindung geht, und kostet zusätzlichen Speicher. Deutlich größer.

Beide erfüllen die drei Vorgaben am Handy. Aufwand und Speicher sind hier nicht gemessen.

## Abnahmekriterien

- [ ] Die Architektur ist entschieden und in ADR 0059 nachgetragen, mit den Folgen für ADR 0024 und 0063.
  - Prüfung: critical · Nachtrag vor dem ersten Baupaket · review
- [ ] In der App startet und stoppt ein Knopf den Server. Scheitert der Start, steht der Grund dort.
  - Prüfung: critical · Starten, stoppen, Start mit belegtem Port · Nutzer
- [ ] Läuft der Server, lässt sich die App ganz beenden: kein Fenster, kein Zeichen im Tray. Das Handy bleibt verbunden, ein arbeitender Chat läuft ohne Unterbrechung zu Ende.
  - Prüfung: critical · App während eines laufenden Auftrags vom Handy beenden, unter Linux, Windows und macOS · Nutzer
- [ ] Bei laufendem Server lässt sich die App wieder öffnen und zeigt dieselben Chats. Handy und App arbeiten zugleich; keine Session hat zwei Schreiber, keine Datei des Profils zwei Besitzer.
  - Prüfung: critical · Test mit beiden an derselben Session · standard
- [ ] Der Server startet ohne die App, auch vom Terminal. Die App erkennt ihn und bietet Stoppen an statt eines zweiten Starts.
  - Prüfung: critical · Start im Terminal, danach App öffnen · manual
- [ ] Die App liefert Remote Control nicht mehr selbst aus. Ist der Server aus, sagt sie das und bietet den Start an.
  - Prüfung: critical · Test: Ohne Server ist der Port geschlossen · standard
- [ ] Wer heute über die App freigibt, behält beim Umstieg Adresse, gekoppelte Geräte und ihre Rechte.
  - Prüfung: critical · Umstieg mit einem gekoppelten Handy · Nutzer
- [ ] Stoppen bei arbeitenden Chats nennt sie und fragt nach. Ohne Bestätigung läuft der Server weiter.
  - Prüfung: critical · Test mit laufendem Chat · standard
- [ ] Starten und Stoppen kann nur der Mensch am Rechner, weder ein Agent noch ein Handy.
  - Prüfung: critical · Aufruf aus einer Session und von einem Gerät wird abgewiesen · standard
- [ ] Der Speicher im Leerlauf ist gemessen: nur Server, Server mit App, App wie bisher.
  - Prüfung: review · Zahlen im Ticket · manual

## Comments

- 29.12.2026, Feedback: angelegt aus FB-142. Annahme: Der Server gehört zum Paket der App, eine getrennte Installation gibt es nicht.
- 29.12.2026, Projektleitung: Angenommen als Ziel für Remote Control. Vorschlag an den Nutzer: direkt nach dem Merge von #372 zusammen mit 366, vor 0.1.0; seine Antwort steht aus. Zur Architektur neige ich zu Weg a, ein Kern, in dem Fenster kommen und gehen; der Architekt ist gefragt. **Für 369 heißt das:** eine Freigabe im Kern, ohne Teile, die nur die App hat. Damit ist 369 der erste Schritt hierher.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („ja“):** direkt nach dem Merge von #372, noch vor 0.1.0. Bleibt auf `needs-triage`, bis der Architekt die Architektur beantwortet hat und der Nachtrag zum ADR vorliegt.
- 29.12.2026, Projektleitung: **Architektur:** Der Architekt empfiehlt Weg a, ein Kern, und berichtet, der Nutzer habe ihm in seiner Session drei Fragen beantwortet: Weg a ist recht („ja“); ein Symbol neben der Uhr mit „Server läuft“ und „Server stoppen“, sonst ein Hinweis beim Beenden; Stoppen bei arbeitenden Chats erst nach ausdrücklichem Ja. Texte für ADR 0059, 0063 und 0024: Kanal, `20261229T011107-architekt-376-…`; der Nutzer nimmt den Wortlaut mit 376 an.
- 29.12.2026, Projektleitung: **Vor dem Bau:** Bild für Symbol, Hinweis und Rückfrage; Messung unter Linux, was beim Abmelden mit einem Kern mit Anzeige geschieht; Regel, wann sich ein Update bei laufendem Server installiert (Hinweis von Produkt: Updates installieren sich heute beim Beenden der App).
- 29.12.2026, Projektleitung: **Zeitpunkt noch einmal offen.** Folge, die der Nutzer bei seinem „ja“ nicht kannte: 376 ändert dieselben Stellen beim Beenden wie die Updates, die gerade auf echten Rechnern geprüft werden; vor 0.1.0 müssten die Paketproben für Windows und Linux neu laufen, und ein Bild fehlt noch. Leitung, Architekt und Produkt raten zu „nach 0.1.0“, ich schließe mich an. Bis zu seiner Antwort gilt sein „ja“, begonnen wird nicht. Regel zu Updates bei laufendem Server: Kanal, `20261229T011320-architekt-376-…`; 366 (Entwicklungsstand) davon getrennt halten.
- 29.12.2026, Projektleitung: **Endgültig vom Nutzer entschieden („accepted“ auf die Empfehlung „nach“):** 376 kommt nach 0.1.0, als erstes größeres Stück danach, mit 377 und 378 im Anschluss. Das frühere „vor 0.1.0“ gilt nicht mehr. 366 bleibt vor 0.1.0.
- 29.12.2026, Feedback: Der Nutzer hat entschieden: 376 bis 378 kommen nach 0.1.0.
- 30.12.2026: Die Architektur ist mit [ADR 0071](../../../docs/adr/0071-der-server-ist-die-engine.md) entschieden: zuerst Weg a, später Weg b (515). Beendet der Nutzer die App, läuft der Server weiter, solange Remote Control eingeschaltet ist; sonst endet er mit ihr, wenn sie ihn gestartet hat (Entscheidung 3 in [Server als Engine](../specs/server-als-engine.md)).
- 30.12.2026: Zum Befund: Mit Anzeige gestartet, kann `minimap serve` unter Linux später ein Fenster öffnen (`displaySwitches` in `src/main/adapters/core-launcher.ts`, nur gelesen). Ohne Anzeige geht es nicht.
