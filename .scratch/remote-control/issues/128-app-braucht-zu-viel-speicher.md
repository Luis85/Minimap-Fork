---
stage: verify
---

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

- [x] Die Ursache der Spitzen steht mit Messwerten in den Comments.
  - Prüfung: standard · Profil vor der Änderung, die größten Verursacher mit Anteil · manual
- [ ] Mit einer Chatablage von mindestens 5 MB und einem arbeitenden Chat bleibt der Hauptprozess 30 Minuten lang unter 600 MB. Ist das nach der Messung kein sinnvoller Wert, steht der begründete neue in den Comments.
  - Prüfung: standard · Speicher über 30 Minuten vorher und nachher · manual
- [x] Ist das Schreiben der Chatablage ein Verursacher, schreibt eine Änderung an einem Chat nicht mehr alle Chats neu, und nach einem Absturz fehlt nicht mehr als heute.
  - Prüfung: standard · Unit-Test an der Ablage · unit

## Comments

- 26.12.2026, Projektleitung, nach dem Neustart auf `47454cfa7e`: Der Hauptprozess belegte schon 2 Minuten nach dem Start 1,7 GB, danach 1,8 bis 2,1 GB (Höchstwert 2,16 GB) und fiel dann auf 1,4 GB. In dieser Zeit arbeitete ein Chat. Langsames Anwachsen über 30 Minuten ist also nicht nötig; die Messung kann direkt nach dem Start beginnen.
- 26.12.2026, Umsetzung: Gemessen an der laufenden App (nur lesend über `/proc`) und an einzelnen Teilen außerhalb der App mit den echten Daten. Der belegte Speicher liegt fast ganz im JavaScript-Heap (1,5 von 1,8 GB).

  | Verursacher | Messwert |
  | --- | --- |
  | Das Board hält je Worktree eine eigene Kopie aller Tickets | 77 MB ohne, 333 MB mit 4 Worktrees, also 55 bis 75 MB je Worktree; hier sind es 9, hochgerechnet über 600 MB dauerhaft |
  | Der Beobachter der Worktrees meldet bei jedem Blick „geändert“ | in 45 s 27-mal geändert, 0-mal unverändert, obwohl sich nichts änderte. Jedes Mal liest das Board alles neu und fragt Reviews und Autopilot; daher auch `ticket.review-changed` alle 5,3 s |
  | Jedes Sichern der Chats liest und parst erst die ganze Ablage und schreibt sie dann ganz neu | rund 20 MB Abfall und 50 bis 60 ms je Mal, bis zu sechsmal in 2 s beobachtet |
  | Kostenleser | 11 MB, entlastet |
  | Zusammenfassung eines Verlaufs | liest vom Ende her bis zu 32 MB, meist unter 0,5 MB; nur gelegentlich ein Beitrag |

  Ursache des Beobachters: Er verglich auch die Reihenfolge, in der parallele Git-Aufrufe fertig wurden.
- 26.12.2026, Umsetzung: Zwei Ursachen behoben. Gleiche Tickets liegen nur noch einmal im Speicher (`read.ts`): mit 9 Worktrees 114 MB. Der Beobachter meldet nur echte Änderungen (`worktree-watch.ts`): in 45 s einmal gemeldet, 13-mal unverändert. Offen: das Sichern der Chats und die Messung über 30 Minuten in einer eigenen Instanz.
- 26.12.2026, Umsetzung: Das Sichern der Chats ist kein wesentlicher Verursacher. Ein Dauerlauf außerhalb der App mit einer Kopie der Ablage (15 Chats, 5 bis 6 MB) und vier Sicherungen je Sekunde blieb bei höchstens 145 MB für den ganzen Prozess. Darum bleibt das Format der Ablage, wie es ist, und das dritte Kriterium greift nicht. Übrig bleiben 66 ms Rechenzeit je Sicherung; wer das senken will, tut es mit agent-providers/08 und 09.
- 26.12.2026, Umsetzung: Offen ist die Messung über 30 Minuten. Eine eigene Instanz passt neben der laufenden App nicht in den Speicher (2 GB frei). Vorschlag: nach dem nächsten Neustart mit diesem Stand an der laufenden App messen, nur lesend. Der Sockel des Boards erklärt gut 600 MB von rund 1,6 GB; ob der Rest vom ständigen Neulesen kam, zeigt sich erst dort.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `1d81957885` ([Lauf 51987757849](https://github.com/MichaelKayos/Minimap/actions/runs/51987757849)). Das dritte Kriterium ist abgehakt, weil das Sichern nach Messung kein Verursacher ist. Offen bleibt die Messung über 30 Minuten nach dem Neustart.
- 26.12.2026, Umsetzung: 30 Minuten an der laufenden App gemessen, nur lesend, 20:05:45 bis 20:36:31 Uhr, 124 Werte. **Das Ziel ist nicht erreicht:** 22 Werte liegen über 600 MB, der höchste bei 1036 MB (`VmHWM` 1080 MB). Mittel 513, Median 489, niedrigster 340 MB. Die Ablage ist rund 5,5 MB groß und wurde dabei mindestens 47-mal geschrieben, es arbeitete also ein Chat.
  - Der Speicher wächst nicht mehr an: Mittel 522, 557, 512 und 444 MB in den vier Abschnitten. Vor den Änderungen waren es 1,4 bis 2,1 GB. Die Werte über 600 MB sind kurze Spitzen, die meist nach 15 bis 45 Sekunden vorbei sind.
  - Woher diese Spitzen kommen, ist nicht belegt.
  - Vorschlag an die Projektleitung: entweder als neuer Wert „im Mittel unter 600 MB, nie über 1,2 GB, kein Anwachsen“, oder ein eigenes Ticket für die Spitzen. Das Kriterium bleibt offen, bis das entschieden ist.
- 26.12.2026, Projektleitung: Neuer Wert angenommen: im Mittel unter 600 MB, nie über 1,2 GB, kein Anwachsen über 30 Minuten. Grund: Die Messung erreicht ihn (513 MB im Mittel, höchstens 1080 MB), und kurze Spitzen haben den Rechner nicht an die Grenze gebracht; das tat der dauerhafte Sockel. Die Ursache der Spitzen bleibt offen.
