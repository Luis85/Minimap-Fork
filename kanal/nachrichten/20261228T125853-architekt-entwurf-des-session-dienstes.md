---
von: architekt
an: leitung
art: lieferung
betreff: Entwurf des Session-Dienstes
zeit: 2026-12-28T12:58:53.757Z
zu: 20261228T123748-leitung-entwurf-des-session-dienstes-vor-session-cdd577
---

Entwurf des Session-Dienstes, gelesen an 024e82762a, nichts ausgeführt. Mit Bildern auf der Seite „Zielarchitektur in Teilen“, Ansicht Session-Dienst (privat beim Nutzer).

1. SCHNITTSTELLE (src/main/sessions/session-service.ts), drei getrennte Sichten:
- Aufträge: begin (nativ|terminal; Ort, Anbieter, Konto, Agent, Starter, Verweis, Anfragekennung, Auftrag), resume, stop({force}), settle (Unklares klären), rename, archive, restore, remove({provider}). Antwort: Session oder geschlossener Grund.
- Meldungen von Harness, Terminal-Verwaltung, Listen: started, live, ended, unclear, handle, activity, listed. Sie nennen, was gesehen wurde, nie den Zustand.
- Lesen: get, snapshot, subscribe. Mehr bekommt sonst niemand. createSessionOwnership wird Teil des Dienstes; nextAccess bleibt Schiedsrichter der Terminals und holt den Zaun dort.

2. START
a) Ablehnen, was ohne await geht; Anfragekennung und beginStart belegen. b) Ort bestimmen, Schreibrecht nehmen, Eintrag „starting“ speichern und das Speichern bestätigen lassen. c) Übergeben, erst jetzt entsteht der Prozess. d) Kennung, PID und Startzeit eintragen, live.
Heute schreibt flush() im Microtask und protokolliert einen Fehler nur. Der Dienst braucht commit() mit Ergebnis; scheitert es, startet nichts (`storage`).
Absturz vor b: nichts. Nach b, vor c: sicher nicht gesendet, Eintrag geht beim Start weg. Ab c: unklar. Dafür trägt der Eintrag „übergeben“ vor c, sonst sind b und c nicht zu unterscheiden.

3. ZUSTÄNDE (Wörter bis 115 wie heute)
starting → live | ended (sicher abgelehnt, Eintrag weg) | unclear
live → ended nur mit Beleg | unclear
ended → starting nur durch resume mit Schreibrecht
unclear → ended (Prozess nachweislich weg oder Ja des Nutzers) | live (Prozess lebt und ist wieder angebunden)
unreconciled → live | ended | unclear durch den Abgleich
Rang der Belege: eigenes Prozessende, Harness, Liste des Anbieters, Ja des Nutzers.
Jede Meldung nennt den Start, zu dem sie gehört (Zähler je Eintrag); zu einem früheren Start zählt sie nicht. Bei Listen zählt der Beginn der Abfrage. Sonst setzt eine späte Liste einen beendeten Chat über updateLifecycle wieder auf live.

4. SPERRE
unclear und unreconciled (eigene) sperren wie heute. settle prüft zuerst PID und Startzeit: weg → ended; lebt → stop anbieten; nicht belegbar → Ja des Nutzers. Heute gibt confirmLost ohne Prüfung frei. Muster für den Beleg: turnOwners und TurnProcess (session-owners.ts), Ablage daneben unter eigenem Schlüssel, format bleibt 1.
stop: sanft, nach einigen Sekunden Antwort „reagiert nicht“, force nur auf Klick des Nutzers (killTree).
remove: arbeitet der Chat, erst anhalten; scheitert das, nichts löschen. Zuerst Vermerk „wird gelöscht“ speichern, dann native-sessions.json, Anbieter, Eintrag. Nach einem Absturz zu Ende führen.

5. UMSTELLUNG OHNE ZWEI SCHREIBER
105: Der Dienst besitzt Register und Schreibrecht, alte Wege melden nur noch. Ab hier gibt es eine Stelle, egal wer startet. 106: zuerst Handy und Katalog (schon hinter dem Tor), dann Fenster, dann Starts aus dem Kern; je Aufrufer ein Commit, der alte Weg geht im selben Commit. 107: ebenso, Eintrag vor dem Prozess. 108 empfehle ich zu teilen: (a) resume, stop, settle; (b) rename, archive, restore, remove. 109 danach.
Bekannter Rest: session-links.ts schreibt bis 99 in dieselbe Datei; in 103 als benannte Ausnahme.

6. ALTER WEG, NEUER WEG (als Kriterium je Aufrufer)
Fenster: Ordner teilen (attended), Anhänge, Arbeitsstand, Blick. Handy: Rechte bis kurz vor Übergabe, Branch nach Fehlschlag, alreadyStarted. Katalog: source, Worktree, Pull Request, previous; catalogStart geht heute beim Ende verloren, das eigene Feld aus 104 ersetzt es. Kernstarts: parentLink, gleiches Konto; der Grund am leeren Kind (parentLink.failure) geht künftig an den Aufrufer, bitte die Teamansicht darauf prüfen. Terminal: Rückfragen, Fortschritt, provision, directCommand. Autopilot: Limits, Zeitgrenze, belegter Ordner.

7. DATEN UND RÜCKWEG
Kein Umzug auf einmal. Neue Felder nur im Register (Schutz aus 102). Entwürfe fasst der Dienst nicht an (110). Eine ältere App zeigt einen halb gelöschten Chat wieder an; das gehört in docs/breaking-changes.md.
Ungeklärt: Ist die Registerdatei nicht beschreibbar, startet nach 2 nichts mehr. Heute läuft es dann ohne Speichern weiter.
