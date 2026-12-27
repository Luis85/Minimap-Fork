# Remote Control am lokalen Terminal freigeben

26. Dezember 2026 · Die Ausnahme für Kopplung und Rechte ist durch die Entscheidung des Nutzers in #384 angenommen. Die genaue Bedienung und die technische Ausgestaltung sind Entwurf im [Serverplan](../../.scratch/remote-control/specs/cli-server.md).

## Anlass

[ADR 0059](0059-kern-ohne-fenster-mit-lokaler-tuer.md) sieht einen Kern je Profil vor. Im [Zielbild von #369](../../.scratch/architecture/specs/zielarchitektur.md) braucht die Kopplung ein Fenster (E87), und Geräte lesen ohne Fenster nur (E148, E203). Auf einem Rechner ohne Desktop wäre damit weder die Ersteinrichtung noch die Arbeit an einer Session möglich.

## Entscheidung

Nur im ausdrücklich gestarteten Remote-Control-Modus darf der Mensch am lokalen interaktiven Terminal ein Gerät koppeln und ihm Rechte für ausdrücklich ausgewählte Projekte geben. Der normale Aufruf von `minimap serve` bleibt unverändert. Die Ausnahme erweitert E87, E148 und E203 ausschließlich für diesen Modus. Sie gibt weder einem Agenten noch einem Client-Token, Plugin, Skript oder dem Handy selbst die Befugnis, Geräte zu verwalten.

Der Kern bleibt alleiniger Besitzer des Profils. Die Bedienung durch den Menschen gehört wie die Rückfrage zur Stufe an die lokale Tür. Fachliche Aufrufe des Handys bleiben am gemeinsamen Tor der Art `device`. Es gelten die feste Operationsliste, Journal, Widerruf, Reservierung und gemeinsame Rückfragen aus [ADR 0054](0054-http-auf-loopback-als-gesicht-des-katalogs.md). Der Zugang im LAN folgt [ADR 0053](0053-fernzugriff-vom-handy-im-lokalen-netz.md). Der Modus erweitert die verfügbare Projektmenge nie über die Startauswahl hinaus.

## Folgen

Eine Geräteidentität allein gibt im Servermodus keinen Projektzugriff. Umgekehrt darf eine hier erfolgte Kopplung im Fenster keine profilweiten Leserechte erzeugen. Das erfordert eine unterscheidbare, projektgebundene Erteilung auch beim Wechsel des Betriebsmodus. Wenn die Bindung nicht darstellbar oder ungültig ist, wird der Zugriff verweigert. Erst nach der Nachprüfung der Gerätetickets in #369 darf die Ausnahme auf diesen Wegen wirksam werden (E229, E230).

## Zuerst der kurze Weg

27. Dezember 2026, vom Nutzer entschieden. Bis das Tor für Geräte in #369 steht, trägt der Server das heutige Remote Control (Tickets 145 bis 147). Dafür gelten zwei Abweichungen: Die Rechte gelten je Gerät für alle am Server freigegebenen Projekte zusammen, und ein richtiger Einmalcode genügt zum Koppeln, ohne Bestätigung der Kennung am Rechner. Rechte je Projekt kommen mit 86 bis 89.

Drei Grenzen gelten dabei ohne Ausnahme: Der Server hat einen eigenen Gerätebestand, sodass kein in der App gekoppeltes Gerät am Server gilt und umgekehrt. Er zeigt nur die beim Start gewählten Projekte, auch keine laufenden Sessions oder zuletzt geöffneten Projekte außerhalb der Auswahl. Was das ganze Profil betrifft, ist gesperrt. Terminals bleiben nur lesbar.

## Verworfene Möglichkeiten

- Nur lesen oder vorab im Fenster koppeln setzt zur ersten Einrichtung einen bedienbaren Desktop voraus.
- Einen zweiten Serverkern zu starten dupliziert Profilsperre, Sessionbesitz und Widerruf.
- Den normalen Start von `serve` generell zum Verwalten von Geräten zu ermächtigen würde bestehende Installationen und Dienste ungefragt verändern.
