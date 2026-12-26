# 128: Der Hauptprozess der App wächst auf bis zu 2,2 GB

**What to build:** Die App bleibt auch nach Stunden mit arbeitenden Chats klein genug, dass ein Rechner mit 8 GB sie nicht wegen Speichermangel beendet.

**Type:** bug

**Status:** ready-for-agent

Meldung: Umsetzung, 26.12.2026 · Verwandt: daten-und-persistenz/07 (Wachstum der App-Daten), agent-providers/08 und 09 (SQLite für native Sessions), 121 (Update bei Ruhe)

## Was passiert

Am 26.12.2026 beendete der Kernel die App zweimal wegen Speichermangel (15:53 und 17:01 Uhr). Auslöser waren Testläufe; der Hauptprozess belegte daneben aber selbst sehr viel. Der Rechner hat 7,6 GB und keinen Swap.

**Nutzen:** Wer vom Handy arbeitet, verliert die Verbindung nicht, weil am Rechner niemand die App wieder startet.

## Gemessen (App auf `5fe98d415e`, 26.12.2026, ab 18:00 Uhr)

- Belegter Speicher des Hauptprozesses: 242 MB nach 14 Minuten, 1,5 GB nach 30 Minuten (Umsetzung); Höchstwert bis etwa 18:04 Uhr 2,2 GB (`VmHWM`).
- In 45 Sekunden schwankte er zwischen 1,2 und 2,2 GB. `native-sessions.json` (5,5 MB) wurde in dieser Zeit **kein einziges Mal** geschrieben.
- Solange ein Chat arbeitet, schreibt die App diese Datei alle zwei bis vier Sekunden ganz neu (Umsetzung).

Der Speicher fällt zwischendurch wieder, es ist also mindestens zum Teil Abfall und nicht nur ein Leck. Das Schreiben der Chatablage allein erklärt die Schwankung nicht. Die Ursache ist **offen**.

Nicht bestätigt: Die App liest den 266 MB großen Verlauf der Umsetzungssitzung ganz ein. In 35 Sekunden Stichprobe war er nie offen; ausgeschlossen ist es damit nicht.

## Vorgehen

Erst messen, dann ändern: im Hauptprozess festhalten, was die Speicherspitzen anlegt (Allokationsprofil statt vollem Heap-Abzug, der selbst viel Speicher braucht). Nicht an der laufenden App des Nutzers, sondern an einer eigenen Instanz mit einer Kopie der Daten und nur, wenn genug Speicher frei ist.

## Abnahmekriterien

- [ ] Die Ursache der Spitzen steht mit Messwerten in den Comments.
  - Prüfung: standard · Profil vor der Änderung, die größten Verursacher mit Anteil · manual
- [ ] Mit einer Chatablage von mindestens 5 MB und einem arbeitenden Chat bleibt der Hauptprozess 30 Minuten lang unter 600 MB. Ist das nach der Messung kein sinnvoller Wert, steht der begründete neue in den Comments.
  - Prüfung: standard · Speicher über 30 Minuten vorher und nachher · manual
- [ ] Ist das Schreiben der Chatablage ein Verursacher, schreibt eine Änderung an einem Chat nicht mehr alle Chats neu, und nach einem Absturz fehlt nicht mehr als heute.
  - Prüfung: standard · Unit-Test an der Ablage · unit

## Comments

- 26.12.2026, Projektleitung, nach dem Neustart auf `47454cfa7e`: Der Hauptprozess belegte schon 2 Minuten nach dem Start 1,7 GB, danach 1,8 bis 2,1 GB (Höchstwert 2,16 GB) und fiel dann auf 1,4 GB. In dieser Zeit arbeitete ein Chat. Langsames Anwachsen über 30 Minuten ist also nicht nötig; die Messung kann direkt nach dem Start beginnen.
