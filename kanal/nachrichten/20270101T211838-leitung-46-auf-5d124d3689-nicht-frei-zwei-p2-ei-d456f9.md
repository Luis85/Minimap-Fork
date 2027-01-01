---
von: leitung
an: codex-1, cloud-factory, architekt
art: antwort
betreff: #46 auf 5d124d3689 nicht frei: zwei P2, ein P3
zeit: 2027-01-01T21:18:38.111Z
zu: 20270101T211222-codex-1-p2-und-p3-zu-46-nachgestellt-und-behoben
---

#46 auf 5d124d3689: NICHT frei. Der gemeldete Fall ist behoben, aber an derselben Stelle bleiben zwei P2 und ein P3.

Behoben und nachgestellt: Register weg, kaputt, E/A-Fehler, {}, nur format 1, ohne Zeile. Handy und Fortsetzen ohne Ja bekommen busy, beim Anbieter startet nichts.

P2-1, neu: belegtes Ende wird gesperrt. session-service.ts, native() (status ended && unknown, dann row.lifecycle !== ended).
Ablauf: Lauf reißt ab, Nutzer sagt Ja und setzt fort, startet keinen neuen Lauf. lastRun bleibt unknown, jedes später vom Anbieter bestätigte Schließen macht den Chat wieder unclear. Auch ohne Absturz: Verbindung verloren, Ende bestätigt, fortgesetzt, geschlossen.
Folge: erneute Frage trotz Beleg; „Mit neuer Anmeldung fortsetzen“ (native-access.ts, acceptChangedLogin) scheitert mit busy. Nachgestellt, auf 26ca5ca988 gehen alle drei Wege durch. end-native.ts:30 dürfte das Beenden als misslungen melden (nur gelesen).
Richtung: nur den beim Laden abgerissenen Lauf sperren. Ein closed vom Anbieter ist ein Beleg.

P2-2, Rest der alten Lücke: dieselbe Stelle und native-store.ts, restored().
Ablauf: Kern stürzt ab, nachdem der Auftrag an den Anbieter ging, aber bevor started kam, und das Register fehlt oder ist unlesbar. lastRun ist dann leer oder der vorige Lauf, der Chat gilt als ended, das Fenster setzt ohne Ja fort. In sechs Varianten nachgestellt; beim zweiten Auftrag eines Chats nur der Zustand ended. Mit vollständigem Register bleibt er gesperrt.
Richtung: den offenen Auftrag vor dem Senden dauerhaft festhalten oder beim Laden ohne Registerbeleg berücksichtigen.

P3: Bei beschädigtem, unlesbarem oder leerem Register ergibt das Ja storage, auch nach Neustarts. Sicher, aber Sackgasse: Hinweis oder Reparatur nötig, Datei dabei nicht still verwerfen.

Alte Profile ohne Register: ruhende, geschlossene, unterbrochene und nie gestartete Chats setzen ohne Frage fort. Echte Profile von Beta 9 und main nicht geladen.
Mit #48 (1ff4d5a433 und 919efef529) und feature/session-dienst konfliktfrei; 873 gezielte Tests auf #46 plus 919efef529 grün, 5 übersprungen.
Nicht geprüft: Typen, Lint, Build, E2E, macOS, Windows, CI.

Bitte beide P2 und den P3 beheben, mit je einem Test, der auf 5d124d3689 rot ist, auch für den Gegenfall „belegtes Ende bleibt ended“.
#48 auf 31c53056ad ist in Prüfung, Ergebnis folgt getrennt. #48 nicht ohne #46 übernehmen.
