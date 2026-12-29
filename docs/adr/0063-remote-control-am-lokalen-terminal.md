# Remote Control am lokalen Terminal freigeben

26. Dezember 2026 · Die Ausnahme für Kopplung und Rechte ist durch die Entscheidung des Nutzers in #384 angenommen. Die genaue Bedienung und die technische Ausgestaltung sind Entwurf im [Serverplan](../../.scratch/remote-control/specs/cli-server.md). „Entscheidung“ und „Folgen“ sind teilweise ersetzt, siehe [Nachtrag vom 29. Dezember](#nachtrag-ein-weg-für-app-und-server).

## Anlass

[ADR 0059](0059-kern-ohne-fenster-mit-lokaler-tuer.md) sieht einen Kern je Profil vor. Im [Zielbild von #369](../../.scratch/architecture/specs/zielarchitektur.md) braucht die Kopplung ein Fenster (E87), und Geräte lesen ohne Fenster nur (E148, E203). Auf einem Rechner ohne Desktop wäre damit weder die Ersteinrichtung noch die Arbeit an einer Session möglich.

## Entscheidung

_Teilweise ersetzt, siehe Nachtrag vom 29. Dezember: Die Bindung der Rechte an ausgewählte Projekte und die Grenze der Startauswahl gelten nicht mehr._

Nur im ausdrücklich gestarteten Remote-Control-Modus darf der Mensch am lokalen interaktiven Terminal ein Gerät koppeln und ihm Rechte für ausdrücklich ausgewählte Projekte geben. Der normale Aufruf von `minimap serve` bleibt unverändert. Die Ausnahme erweitert E87, E148 und E203 ausschließlich für diesen Modus. Sie gibt weder einem Agenten noch einem Client-Token, Plugin, Skript oder dem Handy selbst die Befugnis, Geräte zu verwalten.

Der Kern bleibt alleiniger Besitzer des Profils. Die Bedienung durch den Menschen gehört wie die Rückfrage zur Stufe an die lokale Tür. Fachliche Aufrufe des Handys bleiben am gemeinsamen Tor der Art `device`. Es gelten die feste Operationsliste, Journal, Widerruf, Reservierung und gemeinsame Rückfragen aus [ADR 0054](0054-http-auf-loopback-als-gesicht-des-katalogs.md). Der Zugang im LAN folgt [ADR 0053](0053-fernzugriff-vom-handy-im-lokalen-netz.md). Der Modus erweitert die verfügbare Projektmenge nie über die Startauswahl hinaus.

## Folgen

_Teilweise ersetzt, siehe Nachtrag vom 29. Dezember: Eine Kopplung gilt für das ganze Profil, in der App und am Server._

Eine Geräteidentität allein gibt im Servermodus keinen Projektzugriff. Umgekehrt darf eine hier erfolgte Kopplung im Fenster keine profilweiten Leserechte erzeugen. Das erfordert eine unterscheidbare, projektgebundene Erteilung auch beim Wechsel des Betriebsmodus. Wenn die Bindung nicht darstellbar oder ungültig ist, wird der Zugriff verweigert. Erst nach der Nachprüfung der Gerätetickets in #369 darf die Ausnahme auf diesen Wegen wirksam werden (E229, E230).

## Nachtrag: Ein Weg für App und Server

29. Dezember 2026. Vorgabe des Nutzers: „Ich will hier keine 2 wege gehen, was die app kann kann der server“ und „wir haben app/server remote control parität vor dem merge“. Den Wortlaut nimmt der Nutzer mit #372 an. Der Nachtrag ersetzt den Abschnitt „Zuerst der kurze Weg“ vom 27. Dezember und dessen drei Grenzen (eigene Geräte, nur die Startauswahl, Profilweites gesperrt) sowie die Bindung der Rechte an ausgewählte Projekte unter „Entscheidung“ und „Folgen“.

- **Ein Weg.** App und Server nutzen denselben Code, dieselbe Adresse und dasselbe Zertifikat. Was ein Handy an der App darf, darf es am Server, mit denselben Rechten des Geräts. Eine eigene Erlaubnisliste des Servers gibt es nicht mehr.
- **Ein Gerätebestand.** Ein in der App gekoppeltes Handy arbeitet am Server ohne neue Kopplung weiter, mit seinen Rechten, und umgekehrt (vom Nutzer am 29. Dezember bestätigt). Ein Entzug gilt sofort überall: für neue Aufträge, wartende Nachrichten und offene Verbindungen. Erlaubnisse, die das Gerät einem Chat schon gab, gelten weiter, bis der Nutzer sie zurücknimmt; Minimap nennt ihm die Chats sofort. Geräte aus dem bisherigen Bestand des Servers werden neu gekoppelt.
- **Projekte wie in der App.** Die Projekte beim Start sind die, die der Server öffnet, keine Grenze mehr. Ein gekoppeltes Handy sieht auch zuletzt geöffnete Projekte des Profils und kann sie öffnen, soweit die App das erlaubt (vom Nutzer am 29. Dezember bestätigt). Ein Ordner, den nur ein Client-Token am Server öffnete, gehört nicht dazu: Ihn wählte kein Mensch.
- **Erlaubnisse wie in der App.** „Alles erlauben“ verlangt beide Rechte des Geräts und fragt vorher nach. Es bleibt am Chat sichtbar und lässt sich zurücknehmen. Ein Auftrag vom Gerät läuft höchstens mit dem Profil, das am Rechner gewählt ist, oder mit einer so erteilten Erlaubnis.
- **Eine Freigabe je Kern.** App und Terminal schalten dieselbe Freigabe ein. Sie läuft, solange der Schalter in der App an ist oder ein `serve --remote` offen ist. Endet das Terminal, endet nur sein Grund; ist der Schalter in der App an, läuft sie weiter, solange der Kern läuft. Ohne Fenster endet er nach dem Terminal, sobald nichts mehr arbeitet ([ADR 0059](0059-kern-ohne-fenster-mit-lokaler-tuer.md)); das ändert erst remote-control/376. Ausdrückliches Ausschalten an einem der beiden Orte beendet sie ganz. Der Haken „Beim Start von Minimap aktivieren“ ist etwas anderes als dieser Schalter: `serve --remote` und das Ausschalten am Terminal ändern ihn nicht, mit ihm beginnt die Freigabe beim nächsten Start wieder. Fenster und Terminal zeigen, dass sie läuft und wer sie eingeschaltet hat.

**Bleibt.** Geräte koppeln und Rechte erteilen darf nur ein Mensch am Rechner, im Fenster oder am interaktiven Terminal, kein Agent, Client-Token, Plugin, Skript und kein Handy. Jeder Weg nennt das Recht, das er verlangt; ein Weg ohne Angabe ist gesperrt. Terminals, die ein Fenster brauchen, lehnt der Server mit einem Grund ab. Der Zugang bleibt auf das lokale Netz beschränkt ([ADR 0053](0053-fernzugriff-vom-handy-im-lokalen-netz.md)). Der Aufruf von `minimap serve` ohne `--remote` ändert sich nicht: Er schaltet die Freigabe ein, wenn in der App „Beim Start von Minimap aktivieren“ gewählt ist, und verwaltet keine Geräte.

**Offen.** Ein Prozess mit den Rechten des Benutzers kann ein Terminal nachbilden, das Programm der App selbst mit einer eigenen Leitung starten oder die Dateien des Profils ändern. So könnte er ein Gerät koppeln und ihm Rechte geben, die dauerhaft auch in der App gelten. Der Kern lehnt den Start mit dem Token einer Minimap-Session ab; das hält irrende Agenten auf, keinen Angreifer. Eine Bestätigung außerhalb des Terminals kommt mit remote-control/366.

**Folgen.** Ein gekoppeltes Handy ist ein Zugang zum ganzen Profil, auch wenn am Rechner niemand sitzt. Mit „Alles erlauben“ arbeitet ein Agent dort ohne Rückfrage. Wer ein Handy verliert, entzieht ihm die Rechte am Rechner. Rechte je Projekt (86 bis 89) engen das später ein.

**Verworfen.** Ein eigener, engerer Weg für den Server: Er war als Übergang gedacht, verlangte ein zweites Koppeln und blieb bei jeder neuen Funktion zurück.

## Verworfene Möglichkeiten

- Nur lesen oder vorab im Fenster koppeln setzt zur ersten Einrichtung einen bedienbaren Desktop voraus.
- Einen zweiten Serverkern zu starten dupliziert Profilsperre, Sessionbesitz und Widerruf.
- Den normalen Start von `serve` generell zum Verwalten von Geräten zu ermächtigen würde bestehende Installationen und Dienste ungefragt verändern.
