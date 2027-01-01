# Remote Control per CLI

[Draft #384](https://github.com/MichaelKayos/Minimap/pull/384) auf #372 · Profil **komplex** · 26.12.2026 · [Clickdummy](../prototype/cli-server/README.md) · [ADR 0063](../../../docs/adr/0063-remote-control-am-lokalen-terminal.md)

Ein Rechner im lokalen Netz stellt ausgewählte Projekte bereit. Der Mensch startet Minimap im Terminal, koppelt dort ein Handy und entscheidet, in welchem Projekt dieses Gerät arbeiten darf. Auf dem Handy entsteht eine Session. Das Terminal kann offen bleiben, ohne dass jemand das Desktopfenster bedienen muss.

## Nachtrag vom 29. Dezember 2026: ein Weg für App und Server

Der Nutzer: „App oder CLI starten Server. Beide ermöglichen und machen das gleiche.“ ([Ticket 369](../issues/369-ein-weg-fuer-app-und-server.md)). Je Kern gibt es eine Freigabe, die App und Terminal einschalten, mit denselben Geräten, Rechten, Projekten und Wegen. Damit gelten nicht mehr:

- **E3** und in A2 bis A4 die Rechte je Projekt und die Beschränkung auf die Startauswahl: Rechte gelten je Gerät, sichtbar sind die offenen und die zuletzt geöffneten Projekte wie in der App.
- in **E2** die getrennte Kopplung und in **E4** der Satz, dass Operationen außerhalb der Geräteliste am Server gesperrt sind.
- `--folder` als Pflicht unter „Bedienung“, Schritt 1.

Es bleibt: Geräte und Rechte gibt nur der Mensch am Rechner; jeder Weg nennt sein Recht in [`ways.json`](../../../fixtures/remote-control/ways.json); Terminals ohne Fenster sind nur lesbar.

## Problem

Wer nur Terminalzugang zum lokalen Rechner hat, kann Remote Control derzeit nicht vollständig einrichten. Die bisherige Freigabe bietet außerdem keine explizite Beschränkung auf die bei diesem Aufruf ausgewählten Projekte. Quelle ist der Auftrag zu #384 vom 26.12.2026.

## Hypothese

Mit einer ausdrücklichen Freigabe am lokalen Terminal und denselben geprüften Operationen wie im Fenster kann der Mensch am Handy arbeiten, während auf dem Rechner kein Renderer läuft.

## Ziel

Zwei Geräte können mit unterschiedlicher Projektauswahl dieselbe erlaubte Session nutzen. Ein drittes Projekt bleibt unsichtbar. Der Leerlaufvergleich unter A6 belegt den Ressourcenbedarf. Aktualisierungen unterbrechen die Arbeit nicht.

## Anforderungen

- **A1** · muss · Der CLI-Start stellt die ausgewählten Projekte ohne Desktopfenster bereit. · Quelle: Auftrag #384
- **A2** · muss · Nur der Mensch am lokalen Terminal darf im expliziten Modus Geräte koppeln, Rechte vergeben und entziehen. · Quelle: Entscheidung 26.12.2026, ADR 0063 Auf dem kurzen Weg (145 bis 147) gelten Rechte je Gerät für alle gewählten Projekte zusammen, und der Code genügt zum Koppeln (Entscheidung 27.12.2026); Rechte je Projekt kommen mit 86 bis 89.
- **A3** · muss · Gekoppelte Clients können Sessions starten, verfolgen und mit den jeweiligen Rechten bedienen. · Quelle: Auftrag #384
- **A4** · muss · Die Projektgrenze gilt für jeden Zugriff, auch nach Entzug und Wiederverbindung. · Quelle: Entscheidung 26.12.2026, ADR 0063 Auf dem kurzen Weg ist die Grenze die Startauswahl, für jedes Gerät dieselbe.
- **A5** · muss · Der Server beendet seine Freigabe geordnet und beachtet laufende Arbeit. · Quelle: ADR 0059 und Z263
- **A6** · muss · Der Server verbraucht im Leerlauf weniger Speicher ohne zusätzliche CPU-Last oder Projektabfragen. · Quelle: Auftrag #384, Messvorschlag unten
- **A7** · muss · Nach einem Live-Update erscheint nur der Hinweis zum selbst gewählten Neustart. · Quelle: Ergänzung zu #384 vom 26.12.2026

## Bedienung

Vorgeschlagene Syntax im installierten Paket. Der frühere Entwurf mit `minimap remote serve` entfällt. Der Einstieg bleibt der von [ADR 0059](../../../docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md).

~~~text
$ minimap serve --remote --folder ./Website --folder ./Archiv
Bereit · https://buero:47831 · Website, Archiv
[G] Geräte   [K] Koppeln   [R] Rechte   [E] Entfernen   [S] Freigabe beenden

K → Einmalcode 426813 · einmalig, noch 30 Minuten
    Neues Gerät B7K4D2 · Kennung am Handy vergleichen
    Website    [x] Lesen und Aufträge   [x] Sessions starten   [ ] Zusatzrechte
    Archiv     [ ] Lesen und Aufträge   [ ] Sessions starten   [ ] Zusatzrechte
    Nur Website für B7K4D2 freigeben? [j/N]
~~~

Beispielwerte nach Auswahl. Bei einem neuen Gerät ist zunächst kein Projekt markiert. „Lesen und Aufträge“ umfasst auch Aufträge an freie Terminal-Sessions und kann dort Befehle im Benutzerkonto ausführen. Das Terminal weist vor der Bestätigung darauf hin. „Zusatzrechte“ erlaubt die Beantwortung von Freigaben sowie freie Terminaleingaben. Einmalcodes erscheinen ausschließlich in der interaktiven Ansicht. Normale Statusausgaben, Historie und Logs enthalten keinen Code. Rückfragen des Kerns und Geräteverwaltung teilen sich die Eingabe, jeweils genau ein Dialog hat den Fokus. Abbrechen verwirft die offene Auswahl.

1. **Start.** Mindestens ein expliziter Ordner, laufendes lokales Terminal, ein Profil. Die CLI prüft die Auswahl vollständig. Bereit erst nach Öffnen der Projekte, Prüfung von Zertifikat und Gerätebestand und erfolgreicher HTTPS-Bindung. Bei Fehler die konkrete Ursache am Rechner nennen, den Versuch vollständig zurücknehmen und mit Fehlercode enden. Bei einem schon laufenden Kern keine stillschweigende Erweiterung über die lokale Tür. Ein zweiter Start verweist auf den aktiven Kern.
2. **Verbinden.** „Koppeln“ oder die vorgeschlagene Startoption `--pair` eröffnet am Terminal dieselbe einmalige Einladung. Das Handy gibt den Code ein, zeigt die Kennung und wartet ohne Projektdaten. Bestätigung am Rechner verbindet das Gerät. Falscher Code bleibt korrigierbar, abgelaufene Einladung verlangt einen neuen Code. Bekannte Geräte benötigen eine gültige Erteilung für den Modus. Unter „Geräte“ sind Kennung, Rechte pro Projekt und letzter Kontakt sichtbar.
3. **Arbeiten.** Auf 360 px führt die Projektliste in den vorhandenen Chat von #372. „Website“ ist sichtbar, „Archiv“ bleibt unsichtbar. Ohne Startrecht zeigt der leere Zustand die fehlende Berechtigung. Mit Startrecht beginnt ein nativer Chat, mit Zusatzrechten lässt sich eine Rückfrage beantworten. Ein zweiter berechtigter Client sieht den neuen Stand. Eine getrennte Verbindung beendet keine Session. Nach Wiederverbindung wird der Stand neu gelesen.
4. **Begrenzen.** Ein Entzug am Rechner beendet den betroffenen Zugriff sofort. Die Handyseite verwirft geschützte Inhalte und bietet die verbleibenden Projekte an. Bei Geräteentzug erscheint „Zugriff beendet“. Keine weitere Anzeige über Zurück, Suche, zuletzt geöffnet oder einen gespeicherten Link.
5. **Beenden.** „Freigabe beenden“ beendet nur den LAN-Zugang. Der Kern bleibt bei laufender Arbeit erreichbar. `minimap stop` und Strg+C folgen dem gemeinsamen Lebenszyklus (E6 unten). Das Ende der letzten Handyverbindung ist kein Stoppsignal.

## Entscheidungen und Anschluss an #369

Referenz ist der [Plan Zielarchitektur](../../architecture/specs/zielarchitektur.md), abgeglichen mit [#369 bei 4576046ce2](https://github.com/MichaelKayos/Minimap/blob/4576046ce26124dd54c3928e0c73a1d461f89d09/.scratch/architecture/specs/zielarchitektur.md). Der Plan ist bei Stand #384 `d17c5c8573` inhaltsgleich. Die Existenz eines Tickets in #369 ist kein Nachweis für fertigen Code. Die Nummern E1 bis E8 unten gehören zu #384. Zahlen mit dem Präfix Z verweisen auf die E-Nummern in #369.

~~~mermaid
flowchart TD
  T["Mensch im lokalen Terminal"] -->|serve und Rückfragen| K["Ein Kern je Profil"]
  K --> L["Remote Control · HTTPS im LAN"]
  M["Handy"] --> L
  L -->|Gerätetoken| D["Tor · device"]
  K --> J["Gerätebestand und Journal"]
  J --> D
  D --> F["Projekt und Operation prüfen"]
  F --> O["Handler des Operationskatalogs"]
  O --> S["Session-Register und Schreibreservierung"]
  F -->|Entzug| X["Strom beenden und Vormerkung verwerfen"]
~~~

### E1 · Ein Kern, zwei Betriebsarten

**Entschieden** am 26.12. durch den Nutzer. Ausdrücklich lokale, projektgebundene Gerätekopplung und Rechtevergabe als eng begrenzte Ausnahme zu Z87, Z148 und Z203. Normales `minimap serve` bleibt unverändert. **Vorschlag für die Umsetzung** ist `serve --remote` als Variante von Z98 mit den wiederholbaren `--folder` aus Z80. Keine neue Startlogik in [main/index](../../../src/main/index.ts). Die CLI von #369 erkennt die Optionen, der Kern besitzt Listener und Projekte. Keine eigene Profildatei, kein dauerhafter Hintergrunddienst, kein versteckter Renderer. Das Öffnen eines Fensters am selben Kern ändert die Freigabe nicht.

### E2 · Trennung der Zugänge

[remoteHost](../../../src/main/app/remote-host.ts) und [remoteShares](../../../src/main/remote-control/shares.ts) gehören an den Lebenszyklus des Kerns. Der [HTTPS-Adapter](../../../src/main/adapters/remote-control/index.ts) behält die Adressen und das Format der Handyseite. Nur Seite, `/health` und `/pair` liegen ohne Projektdaten vor der Anmeldung (Z206). Die Paarung gibt erst nach lokaler Bestätigung Zugang. Die Verbindung im Projekt ist HTTPS im privaten LAN nach ADR 0053. `--http` bleibt Loopback mit eigenen Anmeldedaten (Z150). Client- und Maschinentoken öffnen keinen LAN-Zugang. Die Terminalverwaltung gehört ausschließlich an die lokale Tür. Weder MCP noch ein Geräteaufruf oder eine Umgebung mit Session-Token kann Einladungen oder Rechte erteilen.

### E3 · Eine Erteilung je Gerät und Projekt

Vorschlag für den bestehenden Bestand aus agenten-zugriff/59. Zu Profil und Gerätekennung kommen Herkunft der Kopplung, stabile Projektbindung, Rechte und Fassung der Erteilung. Ein gemeinsam genutztes Gerät behält seine bisherige Desktopbindung getrennt. Nur für den Server gekoppelte Geräte erhalten im Desktopmodus keine impliziten Rechte. Bestehende Geräte ohne Serverbindung müssen einmal am Rechner zugeordnet werden. Bei einer erneuten Freigabe mit kleinerer Startauswahl gilt stets der Schnitt. Eine fehlende oder ungültige Zuordnung sperrt den Zugriff.

- Wirksam sind **Startauswahl ∩ gültige Gerätefreigabe ∩ offene, vertrauenswürdige Projekte**. Keine Erweiterung durch weitere Fenster, Token, zuletzt geöffnete Ordner oder verschachtelte Pfade. Vor dem Start kanonisieren, Aliasse zusammenführen, nach einem Austausch des Ordners erneut prüfen. Abgeleitete Worktrees brauchen eine geprüfte Zuordnung zum selben Projekt.
- 6 Ziffern, ein Verbrauch, maximal 30 Minuten und fünf Fehlversuche, maximal 16 Geräte, Kopplung maximal 90 Tage gemäß ADR 0053. Die Bestätigung bindet Einladung, Kennung, Projekte und Rechte. Vor Erteilung Bestand und Journal dauerhaft bestätigen. Widerruf gewinnt sofort im Speicher, auch bei Schreibfehler. Bei unsicherem Stand nicht erneut freigeben. Kein stiller Zertifikatswechsel (Z188, Z207).
- Jedes Lesen, jeder Schreibauftrag und jede Auslieferung nach einer Wartezeit prüft die aktuelle Fassung. Bei Entzug betroffene Abos abbrechen, vorgemerkte Aufträge verwerfen und Verweise ungültig machen. Einen bereits laufenden Agenten dadurch nicht stoppen.

### E4 · Gemeinsame Operationen

Die Bindung erfolgt bei der Auflösung des Aufrufers im Tor. Der Adapter übersetzt Fehlgründe ins bisherige Protokoll. Die Zuordnung ergänzt agenten-zugriff/49, 53 und 61. Kein zweiter Rechtekatalog im Server.

| Handlung am Handy | Vertrag aus #369 | Zusätzliche Bedingung im Servermodus |
| --- | --- | --- |
| Projekte, Sessions und PRs anzeigen | `remote.projects`, `sessions.list/get/read/watch/timeline`, `pullRequests.list/inspect`, `remote.screen` | Auch profilweite Antworten vor Zählung, Paginierung und Ereignisversand auf erlaubte Projekte begrenzen. Nur Kennungen und Anzeigenamen, keine Pfade. |
| Auftrag, Lenkung, Unterbrechen | `sessions.send/steer/interrupt`, `remote.input` mit Auftrag | Projektfreigabe für Aufträge. Unterbrechen erfordert zusätzlich Start- oder Zusatzrecht. |
| Native Session starten | `sessions.start` und Startangaben aus Z235 | „Sessions starten“, nur freigegebene Angebote, kein unbeaufsichtigter Start. Projekt und Worktree am letzten möglichen Punkt prüfen. |
| Rückfrage beantworten, Taste senden | `sessions.answer`, `remote.input` mit Taste oder Text | Zusatzrechte und aktuelle Fassung. Kein `sessions.typePrompt` für Geräte. |

Die Schreibreservierung und das Vormerken gehören dem Session-Register (Z168, Z201, Z234). Fenster und Geräte arbeiten als derselbe Besitzer. Ein fremder Schreiber führt beim Senden zu `session-busy`. Die vorhandenen Grenzen je Gerät gelten auch hier (Z208). Operationen aus #372 außerhalb der Geräteliste, etwa profilweites Ändern von Agenten oder eine Inbox-Aktion ohne Katalogeintrag, werden nicht angeboten und bei direktem Aufruf abgewiesen. Vor Freischaltung im Servermodus braucht jede davon einen eigenen freigegebenen Vertrag. Keine Rückleitung zu fenstergebundenen Diensten. Jeder Weg aus #372 mit seiner Kennung oder Ablehnung steht in [`ways.json`](../../../fixtures/remote-control/ways.json).

### E5 · Ereignisse und Ressourcen

Der [Ereignisstrom](../../../src/main/adapters/remote-control/stream.ts) signalisiert Änderungen. Der Client liest den berechtigten Stand erneut. Keine Projektdaten im Signal. Kein Signal für fremde Projekte. Gemeinsame Beobachter je Projekt erst mit dem ersten berechtigten Abonnement öffnen. Letzte Trennung gibt Beobachter frei, soweit keine Session sie benötigt. Nach Verbindungsabbruch zuerst Rechte und aktuellen Stand lesen, ausstehende Auftrags-ID abgleichen und niemals denselben Start blind wiederholen.

### E6 · Lebenszyklus

Vor dem Öffnen des Listeners alle Voraussetzungen prüfen. Bei einem Teilfehler nur die Ressourcen des eigenen Startversuchs zurücknehmen. Während des Betriebs keine Änderung des Autostarts. Bei einer regulären Abschaltung zuerst keine neuen Aufträge mehr annehmen, Einladungen löschen, Ströme und Listener schließen, anschließend den Kern seine Ressourcen freigeben lassen. Bei laufender Arbeit, ungesicherten Änderungen oder sichtbarem Fenster verweigern `stop` und das erste Strg+C den Kernstopp unter Angabe des Grundes. Ein zweites Strg+C binnen fünf Sekunden folgt dem bestätigten Verhalten aus agenten-zugriff/33. Beim Schließen des Terminals endet die explizite LAN-Freigabe sofort, ein beschäftigter Kern bleibt gemäß Z263 bis zum sicheren Ende. Systemende und Dienststopp folgen Z284 und Z289.

### E7 · Live-Update der Handyseite

Der vorhandene [Dateilader](../../../src/main/adapters/remote-control/page-files.ts) liest heute beim Start eine feste Liste. Der Entwurf ergänzt einen atomaren Wechsel dieser Liste. Nur eine vom vertrauenswürdigen Releaseweg bereitgestellte, vollständig geprüfte und protokollkompatible Handyseite ist zulässig. Keine Updatequelle aus dem Projekt oder vom Handy. Der Desktop-Updater aus ADR 0020 liefert bisher App-Pakete. Die Übergabe einer separat prüfbaren Handyseite ist eine Voraussetzung für Ticket 91.

1. Kandidat getrennt laden. Herkunft, Integrität, Einstieg, referenzierte Assets und Kompatibilität zum laufenden Kern prüfen. Bei Fehler bleibt die aktive Version samt Kennung unverändert.
2. Einstieg und Versionskennung gemeinsam umschalten. Unveränderliche Assets alter Seiten für laufende Clients behalten. Speicher begrenzen, indem alte Pakete bei Bedarf aus dem geprüften lokalen Bestand gelesen werden. Keine beliebigen Pfade aus Anfragen auflösen.
3. Einen Versionswechsel im vorhandenen Kanal signalisieren. Beim Verbinden und Wiederverbinden die verfügbare Version mit der geladenen vergleichen. Einen Hinweis je Gerät und Zielversion zeigen, Schließen merken. Kein Neuladen durch den [Service Worker](../../../src/main/adapters/remote-control/install.ts).
4. Erst der Nutzer lädt neu. Projekt, Chat und ungesendeten Entwurf nur nach erneuter Berechtigungsprüfung wiederherstellen. Keine geschützten Texte in allgemeine Logs oder unverschlüsselte dauerhafte Browserablage schreiben. Ohne sichere Wiederherstellung vor Verlust eines Entwurfs warnen. Eine Binäraktualisierung des Kerns gehört nicht zum Live-Wechsel.

### E8 · Reihenfolge

Erster Schnitt ist **84** mit isolierten Vertragsfällen ohne LAN-Freigabe. Danach 85–90 für den Kern und 91–92 für die Handyseite. 93 und 94 belegen Ressourcen und durchgängige Bedienung. Die offene Nachprüfung aus Z229/Z230 bleibt für die betroffenen Gerätetickets verbindlich. Diese Entscheidung erteilt keine pauschale Freigabe für Schritt 11 von #369.

## Übergang: Was vom Plan der Zielarchitektur abweicht

Stand: Merge von #369 (`9d4625e0a6`) in #384. Die Projektleitung hat dem ersten Punkt am 27. Dezember 2026 zugestimmt.

1. **Wege ohne Operation am Tor (Abweichung von E167).** Sessions, Aufträge, Antworten, Starts, Terminals und Pull Requests führen durch das Gerätetor. Für den Rest der Handyseite aus #372 gibt es dort noch keine Operation: Bilder, Suche, Projekte zur Wahl, Gruppen, Ideen, Draft-PRs, Zusammenfassungen, Inbox, Agenten, Berichte und einige Aktionen am Chat. **Grund:** Jede davon als Operation zu bauen hätte ihn um über vierzig neue Operationen vergrößert, sie wegzulassen hätte dem Nutzer Funktionen genommen, die er täglich benutzt. **Was dafür gilt:** Die Wege stehen fest in `src/main/device-sessions/ways.ts`. Jeder erkennt das Gerät und sein Recht bei jedem Aufruf neu, auch nach einem Entzug bei offener Verbindung. Ein Weg, der dort nicht steht, macht `tests/unit/main/remote-control/ways.test.ts` rot. Am Server gelten sie wie in der App (369). **Ende:** Die Tickets 300 bis 305 ersetzen sie Gruppe für Gruppe; die Liste wird nur kürzer.
2. **Warten statt Ablehnen (Abweichung von E201 und E234).** Arbeitet im Chat ein Agent oder ein Workflow, weist die Zielarchitektur den Auftrag eines Geräts ab. Seit 64 und 251 stellt der Rechner ihn an und schickt ihn nach dem Lauf; in den fremden Lauf geht er nie. So hat es der Nutzer für #372 gewollt („ja zur Warteschlange“). Entzug und Ende der Freigabe verwerfen ihn wie dort.
3. **Älterer Stand beim Nachreichen.** Kannte das Handy den laufenden Auftrag, geht eine Nachricht auch dann hinein, wenn inzwischen ein anderer etwas nachgereicht hat (262). Zwei Nachrichten zugleich gehen nacheinander ab.

## Ressourcen messen (A6)

Kein Desktopfenster, kein versteckter UI-Renderer und kein vorsorglich gestarteter Agent. Schreibt der Nutzer einem Agenten vom Handy, beginnt dieser wie in der App; was ein Agent einem anderen schreibt oder was schon lag, wartet auf den Tipp des Nutzers (E312, [504](../issues/504-hauptchat-am-server-startet-keinen-agenten.md)). Teure Projektdienste erst bei Bedarf laden. Ohne Clients und laufende Arbeit nur die für Erreichbarkeit nötigen Dienste aktiv halten. Nach dem Trennen verwaiste Abonnements entfernen. Laufende Sessions und erforderliche Statusmeldungen weiter bedienen.

| Versuch mit demselben Build und denselben Projekten | Nachweis |
| --- | --- |
| Desktop mit Freigabe und CLI einzeln starten | Zeit bis „Bereit“, Prozessbaum und Speicher der gesamten Prozessgruppe |
| Nach einer Minute Aufwärmen zehn Minuten ohne Clients | CPU-Zeit, typische und maximale Speicherbelegung, Zahl der Projektabfragen |
| Zwei Clients, ein Auftrag, zehnmal trennen und verbinden | Antwortzeit, genau ein Start, offene Verbindungen und Abonnements nach dem Trennen |
| Nach Abschluss erneut zehn Minuten Leerlauf | Keine wachsende Anzahl von Prozessen oder Abonnements, Speicher und CPU wieder nahe dem ersten Leerlauf |

Erfolgskriterium für den ersten Vergleich ist weniger Speicher im Leerlauf als bei der offenen Desktop-App mit Freigabe, ohne höhere CPU-Zeit oder zusätzliche regelmäßige Projektabfragen. Messwerte je Plattform dokumentieren. Absolute Grenzwerte erst nach der Ausgangsmessung festlegen.

## Live-Updates ohne Unterbrechung (A7)

Der Server übernimmt eine neue Version von Remote Control im laufenden Betrieb. Er stellt die Aktualisierung im Hintergrund vollständig bereit und prüft, dass die neue Fassung startbereit ist. Die bisherige Fassung bleibt für laufende Clients nutzbar. Es ist kein manueller Eingriff am Rechner nötig. Erst nach erfolgreicher Bereitstellung erhalten verbundene Geräte über die bestehende Verbindung einen kurzen Hinweis.

> Remote Control wurde aktualisiert. Bitte starte die App neu, um die neue Version zu nutzen.

Der Hinweis lässt sich schließen. Es gibt keinen Installationsdialog, keine erzwungene Aktualisierung der Seite und keinen Countdown. Die Person wählt selbst, wann sie die App neu startet. Bis dahin bleiben Eingabe, Navigation und laufende Aufträge erhalten. Ein Neustart des Clients darf keine Session beenden und keinen Auftrag erneut senden. Im Browser genügt ein bewusstes Neuladen.

Der Server teilt die bereitgestellte Version auch beim Wiederverbinden mit. Nur Clients auf einer älteren Fassung zeigen den Hinweis, höchstens einmal pro Zielversion und Gerät. Nach dem Neustart öffnet sich die aktuelle Fassung ohne erneute Kopplung. Bei fehlgeschlagener Bereitstellung bleibt die letzte funktionierende Version aktiv. Eine bloß verfügbare oder fehlgeschlagene Aktualisierung löst keine Erfolgsmeldung aus.

## Tickets

| Umsetzung | Anforderungen | Wartet auf |
| --- | --- | --- |
| [84 · Projektgrenzen als ausführbare Vertragsfälle festlegen](../issues/84-vertrag-der-projektfreigabe.md) | A1, A2, A3, A4 | – |
| [85 · Remote Control im bestehenden serve starten](../issues/85-serve-mit-projekten.md) | A1, A4 | 84, agenten-zugriff/32, agenten-zugriff/33, agenten-zugriff/47 |
| [86 · Gerätefreigaben je Projekt im Kern führen](../issues/86-geraet-an-projekt-binden.md) | A2, A4 | 84, agenten-zugriff/45, agenten-zugriff/59 |
| [87 · Geräte im lokalen Terminal koppeln und entziehen](../issues/87-geraete-am-terminal.md) | A2, A4 | 85, 86, agenten-zugriff/46, agenten-zugriff/58 |
| [88 · Nur freigegebene Projekte über das Gerätetor ausliefern](../issues/88-projekte-ueber-das-tor.md) | A1, A3, A4 | 87, agenten-zugriff/49, agenten-zugriff/53, agenten-zugriff/63 |
| [89 · Vom Handy aus eine Session starten und führen](../issues/89-session-ueber-geraetetor.md) | A3, A4 | 88, agenten-zugriff/60, agenten-zugriff/61, agenten-zugriff/62 |
| [90 · Freigabe und Kern getrennt beenden](../issues/90-freigabe-beenden.md) | A1, A5, A6 | 85, agenten-zugriff/33, agenten-zugriff/67 |
| [91 · Neue Handyseite im laufenden Server bereitstellen](../issues/91-handyseite-live-bereitstellen.md) | A7 | 84 |
| [92 · Updatehinweis und manuellen Neustart am Handy gestalten](../issues/92-updatehinweis-am-handy.md) | A3, A4, A7 | 88, 91 |
| [93 · Leerlauf des Servers messen und begrenzen](../issues/93-server-leerlauf.md) | A6 | 88, 90, 91 |
| [94 · Server im installierten Paket mit zwei Geräten abnehmen](../issues/94-server-journey.md) | A1, A2, A3, A4, A5, A6, A7 | 89, 90, 92, 93 |

**Kurzer Weg, zuerst gebaut** (Entscheidung des Nutzers vom 27.12.2026: Rechte je Gerät für alle gewählten Projekte, der Code genügt zum Koppeln):

| Ticket | Anforderungen | Wartet auf |
| --- | --- | --- |
| [145 · Projekte und Chatstart im Server ohne Fenster](../issues/145-projekte-und-start-ohne-fenster.md) | A1, A3, A4 | 85 |
| [146 · Geräte des Servers im Terminal koppeln, berechtigen und entfernen](../issues/146-geraete-im-terminal-verwalten.md) | A2, A4 | 85 |
| [147 · Server am Handy freigeben und mit einem Handy durchspielen](../issues/147-server-freigeben-und-durchspielen.md) | A1, A3, A4, A5 | 145, 146 |

**Baufolge.** 84 legt die Fälle fest. Danach können 85 und 86 getrennt entstehen. 87 führt Betrieb und Rechte zusammen, 88 öffnet den lesenden Weg und 89 den schreibenden. 90 kann ab 85 am Lebenszyklus arbeiten. 91 braucht vor dem produktiven Einsatz eine vertrauenswürdige Quelle für die Handyseite. 92 setzt beide Seiten zusammen. 93 misst den vollständigen Betrieb und 94 prüft das Paket.

## Gates

- Die fachliche Ausnahme für die lokale Freigabe ist entschieden. CLI-Syntax, Umsetzung des Paketaustauschs und [Bedienentwurf](../prototype/cli-server/README.md) bleiben Vorschläge. Der Clickdummy ist noch nicht abgenommen.
- Abhängigkeiten aus #369 sind als echte Blocker in den Tickets erfasst. Der Plan ersetzt weder deren Prüfung noch die Freigabe der Geräteschnittstelle. Vor der Integration die aktuelle Fassung von #369 mit den Referenzen in E1–E8 abgleichen.
- Kein Betriebssystemdienst, kein Cloud-Relay und keine Abhängigkeit vom Watcher-PR. Die bestehenden Wege von #372 außerhalb der erlaubten Geräteliste bleiben im Servermodus gesperrt. Die Freigabe setzt die Nachweise 93 und 94 voraus.
