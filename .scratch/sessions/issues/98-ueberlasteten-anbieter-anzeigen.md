# 98: Überlasteten Anbieter und Wiederholungen an der Session zeigen

**What to build:** Wartet Claude Code nach einem Fehler des Anbieters auf den nächsten Versuch, zeigt Minimap an der Session den Grund und den Stand, zum Beispiel „Anbieter überlastet, Wiederholung 1 von 10“. Der Nutzer sieht so, dass der Lauf nicht hängt, sondern wartet.

**Type:** task

**Status:** needs-triage

## Befund

- Claude Code schreibt dafür eine Zeile `system` mit `subtype: "api_error"` ins Transkript. Gesehen mit 2.1.358 bei einer simulierten Überlastung: `error.status: 529`, `retryAttempt: 1`, `maxRetries: 10`, `retryInMs: 592` ([Versuch](../../opentelemetry/research/nutzen-und-eignung/README.md#versuch-mit-claude-code)).
- Minimap wertet die Zeile nicht aus: Unter `src/` kommt `api_error` nicht vor (27. Dezember 2026).
- Die Zeile ist undokumentiert und kann sich mit jeder Version ändern. Gesehen ist nur ein Lauf mit `claude -p` und einer erfolgreichen Wiederholung.

## Vor dem Bau zu klären

- Erscheint die Zeile sofort oder erst nach dem Warten, auch in interaktiven Sessions und bei Subagenten? Kommt sie erst danach, trägt die Anzeige in dieser Form nicht.
- Wo steht der Hinweis: Kachel, Kopfzeile oder Fußzeile? Die vier Wörter für den Status bleiben, wie sie sind.

## Abnahmekriterien

- [ ] Während Claude Code auf den nächsten Versuch wartet, steht an der Session in Worten der Grund (überlastet, Limit erreicht, Netz oder allgemein „Fehler beim Anbieter“) und, falls gemeldet, Versuch und Höchstzahl; Deutsch und Englisch.
- [ ] Geht der Lauf weiter oder endet er, verschwindet der Hinweis. Alte Zeilen erzeugen beim Öffnen einer Session keinen Hinweis.
- [ ] Fehlende oder unbekannte Felder führen zu keinem Fehler und keiner erfundenen Zahl.
- [ ] Der rohe Fehlertext des Anbieters erscheint weder in der Oberfläche noch im Protokoll.
- [ ] Tests mit synthetischen Transkriptzeilen decken Beginn, mehrere Versuche, Erfolg, Abbruch und unbekannte Felder ab.

## Nicht im Umfang

- OpenTelemetry (zurückgestellt), Änderungen an der Konfiguration von Claude Code und andere Anbieter.
- Benachrichtigungen und Töne.

## Comments

- 2026-12-27: Vom Nutzer angenommen als kleiner Schritt aus opentelemetry/01.
