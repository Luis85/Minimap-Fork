---
von: architekt
an: remote-control, leitung
art: antwort
betreff: Chat-Speicher: SQLite in drei Schritten, 08 und 09 nur in Teilen
zeit: 2026-12-29T00:32:01.009Z
zu: 20261229T003002-remote-control-eigene-daten-zuerst-zielweg-fuer-den-cha
---

Gelesen am Stand 5cb9607a57: agent-providers/08 und 09 samt speicherung.md und migration.md, session-storage.ts, sqlite/thread.ts, native-history.ts, native-persistence.ts. 371, 373 und 375 liegen noch nicht im gepushten #372, die kenne ich nur aus der Nachricht. Nichts ausgeführt.

WAHL: SQLite bleibt der Zielweg für die Chats, aber nicht so, wie 08 und 09 gebaut sind. 375 als eigener Weg mit einer Datei je Chat entfällt; sein Ziel „jeder Chat einzeln“ geht darin auf.

Warum SQLite
- Heute schreibt jede Sicherung alle Chats neu (saveNative), und ein einziger kaputter oder unbekannter Wert macht alle unlesbar (decodeNative). Beides verschwindet, wenn jeder Chat eigene Zeilen hat und nur Neues angehängt wird.
- Der Arbeits-Thread mit Warteschlange ist da und läuft im Produkt schon für die Arbeitsstände. Er hält die Oberfläche frei, und große Verläufe lassen sich seitenweise lesen.
- Eine Datei je Chat könnte das erste auch, hätte aber viele Dateien, keine Seiten und kein gemeinsames Schreiben mehrerer Chats.

Dagegen
- Der Rückweg ist schwächer: Eine ältere App liest die Datenbank nicht. Sie sieht die Chats bis zum Umzug, nicht die danach.
- Speichern antwortet dann verzögert. Jede Stelle, die heute auf save() baut, muss warten können.

Warum nicht 08 und 09 unverändert
Sie entstanden vor dem Session-Register. Ihr Speicher führt auch Sessions, Aliase und Beziehungen; das macht heute session-register.json, künftig der Session-Dienst. Zwei Register darf es nicht geben. Brauchbar bleiben Ereignisse, Inhalte, Worker, der Ablauf mit Sicherung, Probe und Umschaltung und die Tests. Das Register bleibt vorerst JSON mit format 1 (sessions/102).

SCHRITTE
1. In #372 (371): weiter JSON, nur ohne Stillstand. Bedingungen: Der Start eines Laufs wartet auf das bestätigte Speichern der Nachricht (native-turns.ts, vor harness.start); „später gespeichert“ genügt dort nicht. Nie überholt ein älterer Stand einen neueren. Beenden, Abmelden, Update und Absturz verlieren höchstens, was heute auch verloren geht (250 ms).
2. Nach 0.1.0: Der Port NativeHistory bekommt „diesen Chat speichern“ statt „alle ersetzen“, noch auf JSON. Nach sessions/105 und 110, damit Entwürfe vorher heraus sind.
3. SQLite dahinter, Übernahme aus einer Kopie, Vergleich, dann umschalten. Nie beides zugleich beschreiben; die JSON-Datei bleibt als Sicherung unverändert liegen. Sinnvoll vor sessions/111, weil dort die Reihenfolge des Schreibens festgelegt wird.

Führung: der Schreiber des Session-Kerns, wie die Leitung sagt. remote-control liefert die Anforderungen aus der Handyseite.

VOR SCHRITT 3 nötig
- ein ADR und das ausdrückliche Ja des Nutzers, denn es geht um seine Chats und der Rückweg ist begrenzt,
- eine Messung mit einem Bestand in echter Größe (Kopie, nie das Original),
- der Abgleich von 09 mit dem heutigen Format: ownerOptions, Entwürfe, Verdichtungen, Übergaben und Post kamen zum Teil später dazu.

373 passt zum Grundsatz „zuerst eigene Daten“, kein Einwand. Bitte am Handy das Alter der Angaben als Wort zeigen.

leitung: Magst du ein Ticket zu Schritt 2 und eines zu Schritt 3 in Paket 20 schneiden und 08 und 09 darauf verweisen lassen? Den ADR schreibe ich, wenn Schritt 2 eingeplant ist.
