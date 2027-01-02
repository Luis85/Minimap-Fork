# Remote Control im Terminal und am Handy

Mit `npm run clickdummy -- remote-control/cli-server` öffnen. Bei 360 px steht der Rechner unter dem Handy. Der Startzustand #koppeln nimmt 426813 an. In #pruefen Kennung vergleichen, Website markieren und mit oder ohne Startrecht bestätigen. #projekte zeigt die erlaubte Auswahl. #lesen zeigt die fehlende Berechtigung. In #chat die Aktualisierung simulieren, im Zustand #update den Hinweis schließen und weiterschreiben. #entzogen entfernt den Zugang. #last lädt zwölf Beispielprojekte.

Echt sind die Komponenten für Kopf und Hinweis sowie die Stile des Handys. Beide Geräte, Eingaben am Rechner, Kennungen, Uhr, Berechtigungen, Session, Update und Neustart sind simuliert. Archiv bleibt in der Simulation gesperrt. Der Clickdummy enthält weder Server noch Zugangsdaten. Die Arbeit am Chat beginnt im Beispiel mit einer bereits laufenden Session.

## Der kurze Weg (145 bis 147)

Der Clickdummy zeigt den späteren Stand mit Rechten je Projekt und Bestätigung am Rechner (86 bis 89). Gebaut ist zuerst der kurze Weg, den der Nutzer am 27.12.2026 gewählt hat: Ein richtiger Code genügt, und Rechte gelten je Gerät für alle freigegebenen Projekte. Am Handy ist es dieselbe Seite wie in der App. Am Terminal sieht es so aus:

```text
$ minimap serve --folder ./website --folder ./shop --remote --pair
Kern bereit
Kein Gerät gekoppelt
Befehle: koppeln, geräte, erlaube oder verbiete <Nummer> <antworten|starten>, entferne <Nummer>, hilfe

(QR-Code)
Adresse: https://192.168.1.20:47832
Code: 426 813 (gilt 30 Minuten für ein Gerät)
Zertifikat · SHA-256: 7A:…:C1

Gerät gekoppelt
  1: iPhone (lesen und Nachrichten senden)
erlaube 1 starten
Geräte
  1: iPhone (lesen und Nachrichten senden, Sessions starten)
entferne 1
Kein Gerät gekoppelt
```
