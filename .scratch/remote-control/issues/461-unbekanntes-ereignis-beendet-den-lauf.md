# 461: Ein unbekanntes Ereignis von Claude beendet den ganzen Lauf

Area: [remote-control](../spec.md)

**What to build:** Ein einzelnes unbekanntes oder abgelehntes Ereignis von Claude beendet den Lauf nicht mehr mit offenem Ausgang, und das Protokoll nennt, was es war.

**Blocked by:** None

**Type:** bug

**Status:** ready-for-agent

Ein Lauf mit Claude endet mit „Ausgang unbekannt“, obwohl nichts stillsteht und Claude weiterarbeitet. Minimap verwirft ihn, sobald der Datenstrom ein einziges Ereignis enthält, das es nicht kennt oder ablehnt (`claude-native.discarded: stream`). Verwandt mit 223, aber nicht der Fall aus 445.

Belegt (Session „Remote Control Neustart nach Absturz“, Server auf `2fd2f5a883`):

- 30.12.2026, 14:48:26 Uhr, Session `833ca0e0…`: vier Minuten nach der letzten Eingabe, kein Stillstand. Zwei Werkzeugergebnisse waren gerade da, die nächste Antwort begann.
- 29.12.2026, 11:28:41 und 15:41:15 Uhr, Session `e81bff85…`: derselbe Grund.

Im Code lehnt `stream()` (`src/main/adapters/claude-native/messages.ts`) vier Dinge ab: eine fremde Form des Ereignisses, einen fremden Blocktyp in `content_block_start`, ein unlesbares Delta und ein Werkzeug, das `use()` in `activities.ts` nicht annimmt. Welches es war, sagt das Protokoll nicht.

- **Vermutet, zuerst zu prüfen:** ein Werkzeug, das dieser Lauf nicht nannte. `use()` lehnt es schon beim Ankündigen ab, etwa wenn der Verlauf nach einem Profilwechsel frühere Werkzeuge nennt; der Kommentar dort beschreibt genau das.
- **Ebenfalls möglich:** ein neuer Blocktyp. In den Mitschriften beider Sessions stehen in Antworten nur `text`, `thinking` und `tool_use`. Das widerlegt es nicht, denn der Block, an dem der Lauf abbrach, fehlt dort womöglich.

Nicht lockern: Ein Werkzeug, das das Profil nicht erlaubt, wird nie ausgeführt. Zu klären ist nur, ob seine bloße Ankündigung den Lauf beenden muss oder ob die Absage der CLI genügt.

- [x] Verwirft Minimap einen Lauf wegen `stream` oder `message`, nennt das Protokoll die Stelle (Form, Blocktyp, Delta, Werkzeug) und den Typ aus einer festen Liste, sonst „unbekannt“. Inhalte, Befehle und Werkzeugnamen stehen nicht darin.
  - Prüfung: critical · nichts Privates im Protokoll · Unit-Test je Stelle
- [x] Ein unbekannter Blocktyp beendet den Lauf nicht mehr; er fällt weg, der Rest der Antwort kommt an.
  - Prüfung: review · Unit-Test mit einem erfundenen Blocktyp vor und nach Text
- [x] Kündigt Claude ein Werkzeug an, das der Lauf nicht hat, läuft nichts davon, und der Ausgang des Laufs ist bekannt statt offen.
  - Prüfung: critical · keine Ausführung ohne Erlaubnis · Unit-Test und Probe mit der echten CLI gegen einen Ersatz der API (vom Nutzer am 30.12.2026 so entschieden; nicht geprüft: echtes Modell, Profilwechsel)

## Comments

- 30.12.2026, Umsetzung: Angelegt auf den Hinweis der Session „Remote Control Neustart nach Absturz“. Vorschlag: nicht mehr in #372, denn der Fehler ist schon im Stand am Server, und jede Änderung am Leser braucht eine neue volle CI und eine neue Prüfung. Danach früh, vor 0.1.0, weil er laufende Arbeit abbricht.
- 30.12.2026, Nachtrag nach der Session „Remote Control Neustart nach Absturz“ (nur gelesen): Vor keinem der drei Abbrüche steht ein Profilwechsel in den Mitschriften, der Modus war in den fünf Stunden davor stets `default`. Ein Wechsel als Auslöser ist damit unwahrscheinlich; ein nicht angekündigtes Werkzeug aus anderem Grund bleibt möglich. In zwei der drei Fälle liefen direkt davor mehrere Aufrufe nebeneinander, darunter der Server `minimap`; der dritte Fall passt nicht dazu. Die Ursache ist offen, darum zuerst das Protokoll (erstes Kriterium).
- 30.12.2026, Projektleitung: Einverstanden. Nach dem Merge von #372 als erster eigener Pull Request, vor 0.1.0. Zuerst das Protokoll der Stelle, dann die Behebung. Die Regel „nicht lockern“ gilt; das dritte Kriterium braucht eine eigene Prüfung.
- 30.12.2026, Umsetzung: Örtlich auf `halt/461` vorbereitet, Basis `06b3d944c4`, nicht gepusht. Kriterien 1 und 2 sind gebaut und mit Unit-Tests belegt: Das Protokoll nennt Stelle und Art aus festen Listen (`fault.ts`), und ein unbekannter Block fällt weg samt seinem Text. Blöcke, deren Typ nach einem Werkzeug klingt, beenden den Lauf weiterhin. Offen ist Kriterium 3 (angekündigtes Werkzeug, das der Lauf nicht hat): erst mit der Probe an der echten CLI, weil davon abhängt, was sie nach der Absage sendet.
- 30.12.2026, Umsetzung, Kriterium 3: **Probe mit der echten CLI 2.1.358**, eigenes leeres HOME, statt der API ein eigener Ersatz am Rechner, der die Aufrufe vorgibt. Vier Fälle: ein erfundenes Werkzeug, `Bash`, `Write`, und `Read` zusammen mit `Bash` und einem fremden MCP-Werkzeug. In jedem lief nichts davon (die Datei, die der Befehl anlegen sollte, fehlt). Die CLI antwortet mit `is_error: true` und „No such tool available: …“, der Lauf endet mit Erfolg.
  - Danach gebaut: Kündigt der Agent ein solches Werkzeug an, geht der Lauf weiter, und es steht im Verlauf als fehlgeschlagen. Das gilt nur, wenn genau diese Absage kommt. Jede andere Antwort oder gar keine lässt den Ausgang offen wie bisher.
  - Unverändert: `Bash`, `Edit` und `Write`, die der Lauf nicht hat, beenden ihn sofort. Rückfragen zu Werkzeugen lehnt Minimap ab wie zuvor.
  - Offen: welche der Stellen die drei Abbrüche am Server auslöste. Das zeigt erst das Protokoll dort.
- 30.12.2026, Umsetzung, **Stand beim Anhalten:** Alle drei Kriterien sind gebaut und getestet, örtlich auf `halt/461` (Worktree `halt-372-proben`), Basis `main` `c80d8ae56e`. Nicht gepusht, kein Pull Request; Text und Datensatz dafür liegen auf dem Branch. Die Kriterien sind hier wieder offen, weil der Code noch nicht in `main` ist. Dort liegt auch der Dauertest zu 466 (Wechsel in ein drittes Projekt).
  - Grün: 111 Testdateien rund um die Chats, 78 Regeltests, volle Prüfkette ohne Push. Es fehlt: CI, unabhängige Prüfung, das Ja des Nutzers.
- 30.12.2026, Umsetzung: Der Nutzer hat den Pull Request freigegeben. Er enthält den Code, dieses Ticket, den Datensatz und einen Dauertest zu 466. Die Kriterien 1 und 2 hake ich nach grüner CI ab. Kriterium 3 bleibt offen: Die Probe oben lief mit der echten CLI, aber gegen einen Ersatz der API, ohne Modell und ohne Profilwechsel. Eine Probe mit echtem Modell braucht ein eigenes Ja des Nutzers.
- 30.12.2026, unabhängiges Gegenlesen (eigener Agent, nur lesend, 15 Abläufe gegen `main` verglichen): nichts Schweres, drei mittlere Befunde, alle mit Tests behoben. Ohne die Absage der CLI bleibt der Ausgang jetzt auch dann offen, wenn der Lauf mit einem Fehler endet. `MultiEdit`, `NotebookEdit`, `PowerShell` und Unteragenten beenden den Lauf wie `Bash` schon beim Ankündigen. Ein Werkzeug ohne Namen ist unlesbar. Dazu: Die Absage muss dasselbe Werkzeug nennen, und Blocktypen mit „call“ gelten als Werkzeug.
  - Bleibt so: Besteht eine Antwort nur aus einem unbekannten Block, ist sie leer, und der Ausgang bleibt offen.
- 30.12.2026, Umsetzung: Pull Request #431, `CI grün` auf `c271f1cbc3`. Die Kriterien sind damit abgehakt. Der Nutzer hat entschieden, dass die Probe mit der echten CLI gegen den Ersatz der API für Kriterium 3 genügt. **Nicht geprüft** sind ein echtes Modell und ein Profilwechsel. Der Claude-Lauf über 30 Minuten in der Abnahme von 0.1.0 (Phase F) bleibt.
