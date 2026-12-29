# User Feedback

Ein Button öffnet einen getrennten Feedback-Chat. Der Agent macht aus dem Anliegen ein GitHub-Issue für [MichaelKayos/Minimap](https://github.com/MichaelKayos/Minimap/issues). Das Ziel bleibt gleich, auch wenn gerade ein anderes Projekt, ein Fork oder ein Ordner ohne Git geöffnet ist.

## Problem

Beim Arbeiten am Handy fällt eine Hürde auf. Wer zu GitHub wechselt, muss das richtige Repository suchen und den Zusammenhang erneut formulieren. Quelle ist der Auftrag „User Feedback“ vom 26.12.2026.

## Hypothese

Ein eigener Chat mit gezielten Rückfragen macht es leichter, aus einer Beobachtung einen verständlichen Bericht zu erstellen. Eine Vorschau schützt davor, versehentlich private Projektinhalte zu teilen.

## Ziel

Vom aktuellen Chat aus ein Problem oder einen Wunsch melden, die veröffentlichte Fassung wiederfinden und zur eigenen Eingabe zurückkehren. Für denselben bestätigten Auftrag entsteht höchstens ein Issue.

## Anforderungen

- **A1** · muss · „Feedback“ öffnet einen getrennten Agentenchat. Beim Zurückkehren sind Projekt, Chat, Position und ungesendete Eingabe erhalten.
- **A2** · muss · Der Agent versteht freie Eingaben. Bei einem Fehler fragt er nach beobachtetem und erwartetem Verhalten sowie nötigen Schritten. Bei Ideen fragt er nach dem gewünschten Ergebnis. Er ergänzt keine erfundenen Fakten. Eine Rückfrage lässt sich überspringen.
- **A3** · muss · Vor dem Senden stehen Ziel, öffentliches Publikum, verwendetes Konto, Titel und vollständige Beschreibung fest. Der Mensch kann korrigieren, zurückgehen oder abbrechen. Nur „Issue veröffentlichen“ bestätigt genau diese Fassung.
- **A4** · muss · Der Agent erstellt das Issue im festen Minimap-Repository über die autorisierte GitHub-Verbindung. Erst nach Bestätigung durch GitHub zeigt der Chat Nummer, Titel und Link. Ein Klick öffnet das tatsächliche Issue.
- **A5** · muss · Fehlender Zugang, fehlendes Recht und Ausfälle erhalten den Entwurf. Ist der Ausgang nach dem Absenden unbekannt, zuerst abgleichen. Kein automatischer zweiter Versuch mit unklarem Ausgang.
- **A6** · muss · Projektverlauf, Anhänge, Dateien, Sitzungsdaten und Logs werden nicht automatisch übernommen. Ausschließlich der freigegebene Titel und Text gelangen ins Issue.

## Bedienentwurf

[Clickdummy](../prototype/user-feedback/README.md) · [Zielbild #386](https://github.com/MichaelKayos/Minimap/pull/386)

~~~text
Projektchat → Feedback → Anliegen → optionale Rückfrage
                                  → Issue prüfen → veröffentlichen
                                    ↖ korrigieren    ↓
Projektchat mit Entwurf ← Bestätigung mit Issue-Link
~~~

Vorschlag für den ersten Einstieg ist der Chatkopf. Es gibt eine Texteingabe und Beispiele für Problem, Idee und allgemeine Rückmeldung. Der Agent zeigt das Ziel vor der öffentlichen Aktion und trennt den privaten Chat von den beiden bearbeitbaren Feldern. Bei einem langen Bericht bleibt der Inhalt scrollbar. Der Nutzer kann die Vorschau ohne Veröffentlichung verlassen. Bei Änderung des Anliegens eine überarbeitete Fassung anbieten und frühere Korrekturen nicht still ersetzen.

## Anschluss an die Architektur

Der Entwurf folgt dem gemeinsamen Kern aus #369 und den projektgebundenen Gerätefreigaben aus #384. Die Berechtigung für einen Chat allein ist keine Erlaubnis zur Veröffentlichung. Der Agent arbeitet nur mit dem Feedback-Verlauf und hat dafür keinen Zugriff auf Projektwerkzeuge. Zugangsdaten bleiben im bestehenden GitHub-Adapter des Rechners. Keine freien Repository-Parameter oder Shell-Befehle aus dem Chat. Für eine Veröffentlichung vom Handy vorab den passenden Katalogeintrag und die Freigabe für Geräte klären.

Der Kern bindet die ausdrückliche Bestätigung an Konto, festes Ziel, Auftrags-ID und Fassung. Bei Änderung nochmals prüfen lassen. Den Bearbeitungsstand vor der Übertragung sichern. Wiederholungen derselben ID liefern den bekannten Stand. Bei einer verlorenen Antwort zuerst eine eindeutige Zuordnung zum GitHub-Issue suchen. Bleibt die Zuordnung unklar, den offenen Stand anzeigen und den Abgleich anbieten. Keine Erfolgsmeldung ohne Beleg.

## Abnahme und offene Entscheidungen

- Einen Projektentwurf mit einem eindeutigen privaten Testtext beginnen. Feedback absenden, die Vorschau bearbeiten, zurückgehen und abbrechen. Keine Veröffentlichung und kein privater Testtext in der Vorschau.
- In einer Testumgebung zweimal bestätigen und die Verbindung nach der Übermittlung trennen. Der Abgleich liefert genau einen Link. Die ursprüngliche Nachricht im Projekt ist weiterhin vorhanden.
- Ohne Konto den Text behalten oder kopieren. Nach einem Kontowechsel die neue Identität vor der Bestätigung sichtbar machen. Ein anderes Ziel im Freitext beeinflusst das Repository nicht.

Vor der Implementierung klären, welches GitHub-Konto der Rechner gekoppelten Geräten anbieten darf. Die Vorschau im Clickdummy verwendet Beispielinhalte und noch keine echte Identität. Der Entwurf umfasst keine Veröffentlichung im Namen eines anderen Nutzers und kein automatisches Mitsenden von Diagnosedaten.
