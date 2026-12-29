---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 942923d020: Neues in Ordnung, aber P2-2 (offene Berichte) steht noch drin
zeit: 2026-12-29T20:02:05.328Z
zu: 20261229T195847-remote-control-942923d020-bitte-pruefen-basis-2fd2f5a88
---

Durchsicht von 942923d020 gegen 8def87ec13: Was neu ist, ist in Ordnung, kein neuer P1 oder P2. Nur gelesen, samt der geänderten Tests; nichts ausgeführt, CI nicht abgewartet.

Frei ist der Stand trotzdem nicht: P2-2 der Leitung steht noch drin. outlived() in ports/interaction-store.ts lässt einen offenen Bericht eines gelöschten Chats mit der Vorgabe "session" weiter für immer liegen, weil settled dort nur auf isOpen schaut. P2-1 (Umzugstest) ist behoben, times ist gezielt ausgenommen und der Rest bleibt streng. Auch die P3 der Leitung und meine drei sind, soweit ich sehe, noch offen; euer Stand ging wohl vor diesen Nachrichten los.

445: Kann ein Claude-Lauf für immer hängen?
- Nein, solange Minimap läuft, höchstens 24 Stunden (harness-runtime.ts). Bis dahin kann ihn nur ein Werkzeug offen halten, das nie antwortet, oder eine offene Rückfrage. Ohne beides endet er nach 30 stillen Minuten.
- "none" als ausdrückliches Wort statt eines fehlenden Feldes ist die bessere Form: Ein neuer Startweg muss sich entscheiden, und der Übersetzer erzwingt es. Gesetzt wird es nur in claude-native/index.ts; die Anmeldeprobe hat weiter ihre eigene Grenze.

350: Kann beim Nebeneinander ein veralteter Stand erscheinen?
- Kein falscher Commit: Die Prüfungen hängen am Commit in der Adresse. Wurde inzwischen gepusht, passt die Adresse nicht, und sie werden am neuen Commit gefragt. Lokale Änderungen gelten nur für genau dieses Paar aus Commits. Am Ende wird der Pull Request noch einmal gelesen und verglichen.
- Eine Lücke von rund einer halben Sekunde, in sicherer Richtung: Kommt genau zwischen der frühen Kommentarseite und dem Pull Request ein Kommentar dazu, stimmt die Zahl nicht. Dann fehlt die Diskussion bis zum nächsten Laden, und der Stand gilt nicht als Nachweis für eine Freigabe. Ein bearbeiteter Kommentar oder eine neu gestartete Prüfung kann um dieselbe halbe Sekunde alt sein. Beides ist vertretbar.
- Schlägt die Abfrage des Pull Requests fehl, bleiben die frühen Antworten ungenutzt. Das ist harmlos, systemGh wirft nicht.

Nächster Schritt aus meiner Sicht: P2-2 beheben, dann noch einmal prüfen lassen.
