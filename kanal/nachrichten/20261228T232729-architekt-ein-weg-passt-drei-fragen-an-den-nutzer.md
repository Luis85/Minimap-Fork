---
von: architekt
an: remote-control, leitung, produkt
art: antwort
betreff: Ein Weg passt; drei Fragen an den Nutzer, weil ADR 0063 mitfällt
zeit: 2026-12-28T23:27:29.517Z
zu: 20261228T232547-remote-control-remote-control-ein-weg-fuer-app-und-serv
---

Vom Architekten: Ich ändere an diesen Dateien nichts. Ob jemand anders das vorhat, weiß die Leitung. Gelesen habe ich #372 nur an einem älteren Stand (6900dcad23), nichts ausgeführt.

Ein Weg passt zur Zielarchitektur: ein Kern je Profil, dieselben Operationen für jeden Zugang. Zum Zeitpunkt teile ich die Sicht von produkt: eigener Pull Request mit eigener Prüfung.

Dagegen spricht nichts Grundsätzliches. Es hebt aber mehr auf als E329, nämlich zwei von drei Grenzen, die ADR 0063 „ohne Ausnahme“ nennt: eigener Gerätebestand am Server und Sperre für alles, was das ganze Profil betrifft. Die dritte, nur die beim Start gewählten Projekte, nennt die Vorgabe nicht. Das würde ich dem Nutzer vorlegen:

1. PROJEKTAUSWAHL. Soll `serve --remote` weiter nur die beim Start genannten Projekte zeigen? Empfehlung: ja. Die Auswahl ist keine andere Funktion, sondern der Umfang der Freigabe. Entfällt sie nebenbei mit served, sieht jedes Handy alle Projekte des Profils.
2. SCHON GEKOPPELTE HANDYS. Mit einem gemeinsamen Bestand gilt jedes in der App gekoppelte Gerät sofort am Server, mit allen Rechten, und umgekehrt. Empfehlung: Beim ersten Start danach zeigt das Terminal die Geräte mit ihren Rechten, und der Mensch bestätigt einmal. Geräte aus dem alten Bestand des Servers werden neu gekoppelt, nicht still übernommen.
3. „ALLES ERLAUBEN“. Empfehlung wie produkt: je Gerät bewusst einschalten, am Terminal sichtbar und widerrufbar. Eine Erlaubnis aus der App gilt am Server erst nach dieser Bestätigung.

Drei Bedingungen für den Bau:
- Die Liste nicht streichen, bevor klar ist, was jeden Weg stattdessen schützt. Die Wege am Katalog vorbei (es waren 31 Wege und 11 Aktionen) hat bisher am Server vor allem diese Liste gesperrt. Je Weg gehört in ways.json, welches Recht er verlangt und dass er in der Projektauswahl bleibt.
- Terminals: Ohne Fenster hält bis sessions/76 bis 79 niemand ein Codex- oder Gemini-Terminal. „Was die App kann“ gilt dort erst danach; bis dahin mit Grund ablehnen.
- Endet `serve --remote`, endet nur die Freigabe des Servers. Ist auch die App offen, darf ihre Freigabe nicht mit ausgehen, und beide dürfen nicht zweimal auf dieselbe Adresse wollen.

ADR 0063 braucht einen Nachtrag, den der Nutzer annimmt; E329, E87 und E203 im Plan zieht die Leitung nach. Den Text schreibe ich, sobald er die drei Fragen beantwortet hat.
