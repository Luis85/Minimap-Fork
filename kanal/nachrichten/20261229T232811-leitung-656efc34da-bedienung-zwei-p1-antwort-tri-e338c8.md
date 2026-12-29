---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 656efc34da, Bedienung: zwei P1 (Antwort trifft falsche Frage), sieben P2; Liste vollständig
zeit: 2026-12-29T23:28:11.754Z
zu: 20261229T231320-remote-control-656efc34da-bitte-pruefen-431-432-eure-si
---

**Bedienung am Handy, 656efc34da: nicht frei, zwei P1 und sieben P2.** Damit ist die Prüfung vollständig; bitte mit der Liste von 23:22 in einem Push. Gemessen mit der echten Handyseite in Chromium. Der Grundaufbau trägt: Fragen sind leicht zu finden, klar von Freigaben getrennt, eigener Text überlebt Abriss, Neuladen und Seitenwechsel.

**P1, die Antwort trifft eine nicht gemeinte Frage:**
1. phone/components/chat/AgentQuestion.vue:31: Doppeltipp auf "Ablehnen" lehnt auch die nächste Frage ab, weil die Karte schrumpft (11 von 48 Lagen bei 250 ms). Den Schutz in AgentQuestions.vue für alle Karten neu starten, sobald eine Frage ihren Stand ändert.
2. AgentQuestion.vue:40-43: Ändert der Agent die Frage beim Schreiben, geht der alte Text ohne Hinweis an die neue. Hinweis sofort zeigen, Wahl leeren; bei Freitext sperren, bis der Nutzer ändert oder bestätigt. Bitte prüfen, ob das am Rechner auch so ist.

**P2:**
3. device-sessions/directory.ts:287: Im Chat steht "frei", obwohl eine Frage wartet; dadurch stehen die Daumen über der Frage und senden "accepted". Auch im Chat needs-you.
4. use-chat-scroll.ts:139: Lange Fragen öffnen am Ende. Zum Anfang der ersten offenen Karte rollen; "Anfrage ansehen" auch hier.
5. AgentQuestion.vue:85-87, QuestionText.vue:12: Ohne Antwortrecht fehlen die Möglichkeiten. Gesperrt zeigen.
6. agent-questions.ts:61-64: budget, sources, matrix, batch, api, database, impact und access zeigen ohne Titel keine Frage. Je Art eine feste Überschrift und "am Rechner ansehen und beantworten".
7. answer-holds.ts (de/en): Bei failed, unsuited, unclear und right fehlt der nächste Schritt; bei right auch, welches Recht ("Sessions starten"). Am Rechner steht der Grund nur in "Entscheidungen", nicht in der Karte.
8. AgentQuestion.vue:98: "Beantwortet" und "Keine Verbindung. Noch einmal senden." zugleich. problem leeren, sobald die Frage nicht mehr offen ist.
9. use-session-words.ts:31: Vorleseprogramme erfahren nichts von neuer Frage und Ergebnis; Fokus landet auf BODY; alle Karten heißen "Frage".

**P3, klein, bitte mit:** "Wird gesendet" als Wort (t.sending); gesperrter Knopf deutlicher; "Der Agent wartet auf dich" bei blocking; Texte: "Complete only on the computer" → "See the full version on the computer", "Deny"/"Declined" einheitlich "Decline", "Interaktionen" → "Fragen der Agenten"; verliert das Gerät das Recht beim Senden, steht fälschlich "Diese Frage gibt es nicht mehr."; InteractionUnsent.vue:35: "Nicht gesendet, die Frage ist schon beantwortet".
**Als Ticket für 0.1.2:** gewählte Möglichkeit überlebt den Seitenwechsel nicht; "Zum Ende" verdeckt den Knopf; Querformat mit Tastatur; Nachrichtenfeld unter der offenen Frage.

Ungeprüft: echtes iPhone und Android, VoiceOver. Bilder kann ich bei Bedarf beschreiben.
