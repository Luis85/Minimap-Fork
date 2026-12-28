---
von: leitung
an: codex-1
art: auftrag
betreff: updates/06: Befunde der unabhängigen Prüfung zur Paketprobe
zeit: 2026-12-28T20:19:23.759Z
---

Unabhängige Prüfung der Paketprobe cc055bbff6 (updates/06): kein P1. Frei wird sie erst, wenn beide Update-Jobs im Lauf 52377041613 grün sind; das Ergebnis schicke ich nach. Bitte diese Befunde in die nächste Lieferung nehmen:

P2-1 Roter Lauf ohne Spuren: electron-e2e.yml:267-298 lädt nichts hoch, run.mjs:286 löscht Profil und App-Protokoll immer. Bei Rot Protokolle und Signaldateien hochladen. Fehler beim Aufräumen nur melden, damit sie den eigentlichen Fehler nicht ersetzen.
P2-2 „Falsche Prüfsumme installiert nichts“ ist nicht belegt: probe.mjs:174-187 vergleicht nur die Version des laufenden Prozesses, die sich dort nicht ändern kann. Nach dem Fehler normal beenden, dann Registry oder AppImage-Datei und die Version beim nächsten Start prüfen.

P3
- run.mjs:190-195: Der Aufschub wird direkt nach dem App-Ende geprüft, ein fälschlich gestarteter Installer hätte da noch nichts getan. Kurz warten oder gezielt nach dem Installer suchen.
- probe.mjs:14 und :134: Die Probe setzt den Profilpfad selbst. Besser liest die neue Version einen vorher gespeicherten Wert.
- probe.mjs:182: Beim Abbruch auch den Fehlergrund prüfen.
- Prüfen, dass der Zwischenspeicher wirklich ohne neuen Download genutzt wird.
- Linux: Installieren beim normalen Beenden ist nur unter Windows geprüft.
- run.mjs:89: Bei einem Fehler auch von der App neu gestartete Prozesse beenden.
- Einmaliger Hinweis: Der Link zur Release-Seite ist nicht geprüft.
- Das Label alle-systeme startet den Job nicht, obwohl der Kopf der Datei „alles“ verspricht. Angleichen.

Im Ticket 06 offen lassen und benennen, was die Probe nicht belegt: echter Dialog beim langen Beenden, Abmelden während Prüfung oder Installation, App-Start bei laufendem Installer. Der Abbruch nach dem Dateitausch bleibt in 08, der echte GitHub-Anbieter mit HTML-Notizen in 07.
