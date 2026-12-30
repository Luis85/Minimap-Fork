# 83: Ausgeführte Änderungen nach einem Entzug ohne geschützte Ergebnisfelder bestätigen

**What to build:** Hat eine Operation eine Änderung bereits ausgeführt und verliert der Aufrufer vor der Antwort den Zugriff, bestätigt das Tor die Ausführung ohne geschützte Ergebnisfelder. Der Aufrufer muss erkennen können, dass er die Änderung nicht wiederholen soll.

**Type:** task

**Blocked by:** agenten-zugriff/82

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Merkmal an der Operation kennzeichnet Antworten mit geschützten Daten. Die Sonderbehandlung für `workflows.ask-assistant` in `checked-reply.ts` entfällt, die erneute Prüfung bleibt.

- [ ] Für jede betroffene Operation mit Wirkung ist im Antwortvertrag festgelegt, wie der Aufrufer eine bestätigte Ausführung ohne Nutzdaten erkennt. Auch Kennungen, Fassungen und Zähler auf Schutzbedarf prüfen. Die Bestätigung ist über alle unterstützten Zugänge eindeutig.
- [ ] Unmittelbar vor der Ausgabe prüft das Tor die erforderliche Stufe für denselben Aufrufer am bereits ermittelten Ziel erneut. Die Prüfung erzeugt keine neue Freigabeanfrage und wahrt die Regeln für Weiterrufe.
- [ ] Bei Entzug oder Ablauf nach bestätigter Ausführung erhält der Aufrufer nur die vereinbarte Bestätigung. Geschützte Felder erscheinen auch nicht in Text, Details oder verschachtelten Antworten. Bei unverändertem Zugriff bleibt die vollständige Antwort erhalten.
- [ ] Ein Test entzieht die Berechtigung zwischen Ausführung und Antwort. Er belegt die Bestätigung, das Fehlen geschützter Daten und genau eine Wirkung. Weder Tor noch Client wiederholen den Auftrag.
- [ ] Bei Entzug vor der Ausführung bleibt die Wirkung aus. Bei fehlgeschlagener oder ungewisser Ausführung wird kein Erfolg bestätigt. Reine Leseantworten bleiben nach Entzug gesperrt.

## Comments

- 2026-12-29, Entscheidung der Leitung: erst nach 0.1.0. Bis dahin bleiben die Antworten auf ausgeführte Änderungen erhalten, damit ein Agent die Änderung nicht versehentlich wiederholt. Siehe [82](82-entzug-vor-der-leseantwort.md).
- 2026-12-30, Hinweis aus der Gegenprüfung von `06ac6f2f17`. Bei `chat.links` auch den Fall ohne Eingabe berücksichtigen. Die Operation ist als schreibend eingeordnet, liefert in diesem Fall aber nur eine Liste. Bei der Prüfung vor der Antwort müssen auch die Titel geschützt bleiben. Ob sich die Stufe eines eigenen Laufs einzeln entziehen lässt, ist noch ungeklärt. Nur dokumentiert, keine Änderung für 0.1.0.
- 30.12.2026, weiterer Hinweis aus der Gegenprüfung. Bei `checks.link` die Antwort mit Dateiname und Revision in die Prüfung vor der Ausgabe einbeziehen. Laut Gegenprüfung fehlt dort die erneute Prüfung. Nur dokumentiert.
