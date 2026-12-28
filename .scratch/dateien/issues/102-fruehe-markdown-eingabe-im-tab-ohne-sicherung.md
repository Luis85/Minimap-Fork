# 102: Frühe Markdown-Eingabe im Tab dahinter bleibt ohne Sicherung

**What to build:** Tippt der Nutzer in eine Markdown-Datei, bevor Minimap deren lokale Sicherung gelesen hat, und wechselt sofort den Tab, bleibt der Text im Tab dahinter ohne Sicherung. Bei einem Absturz kann die Eingabe verloren gehen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Tippt der Nutzer in eine Markdown-Datei, bevor Minimap deren lokale Sicherung gelesen hat, und wechselt sofort den Tab, bleibt der Text im Tab dahinter ohne Sicherung. Bei einem Absturz kann die Eingabe verloren gehen.

Im laufenden Fenster hält der Tab den Entwurf weiter im Speicher. Beim Nachstellen deshalb die lokale Sicherung prüfen, solange der andere Tab vorn ist. Zu diesem Fehlerbild führt das bloße Wechseln des Tabs noch zu keinem Textverlust.

## Was passieren sollte

Nach dem Lesen der Sicherung schützt Minimap den ungespeicherten Text auch dann, wenn der Tab dahinter liegt. Nach einem Absturz lässt sich die Eingabe wiederherstellen. Eine inzwischen neuere Eingabe oder eine fremde Sicherung bleibt erhalten.

## Schritte zum Nachstellen

1. Im Test „Automatisch speichern“ ausschalten. Eine bearbeitbare Markdown-Datei mit bekanntem Inhalt und ohne lokale Sicherung in einem losen Tab öffnen. Beim Wechsel zum zweiten Tab muss der Editor der Markdown-Datei tatsächlich abgebaut werden.
2. Beim Öffnen des Editors die Antwort von `readMarkdownDraft` zurückhalten. Den Text im bereits bearbeitbaren Editor ändern und sofort den anderen Tab nach vorn holen. Den Abbau des Editors prüfen. Die Datei weder speichern noch schließen.
3. Erst im anderen Tab die Antwort ohne gespeicherten Entwurf freigeben. Solange die Markdown-Datei im Tab dahinter liegt, den Sicherungsspeicher für ihren Pfad prüfen. Im nachgestellten Fehlerfall fehlt der Entwurf.
4. Für die Wiederherstellung den Ablauf mit einem erzwungenen Abbruch nach Abschluss des Sicherungsversuchs prüfen. Die Datei nach dem Neustart mit demselben Profil öffnen. Als Gegenprobe ohne Abbruch in den Tab zurückkehren und prüfen, ob der gehaltene Text noch sichtbar ist.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler mit verzögertem Lesen vor der Korrektur nach und besteht danach. Sobald die Antwort verarbeitet ist, enthält die lokale Sicherung den eingegebenen Text mit dem ursprünglichen Dateistand als Grundlage, während der andere Tab vorn bleibt. Der Ablauf gelingt ohne weiteren Tastendruck oder Tabwechsel.
  - Prüfung: standard · Entwurf und Hash des Grundstands im Sicherungsspeicher prüfen · manual
- [ ] Nach einem erzwungenen Abbruch und Neustart lässt sich die ungespeicherte Eingabe aus der lokalen Sicherung wiederherstellen.
  - Prüfung: review · Datei nach Neustart öffnen und wiederhergestellten Text mit der Eingabe vergleichen · manual
- [ ] Eine verspätete Antwort löscht oder überschreibt weder eine neuere Eingabe noch eine fremde Sicherung. Das gilt auch bei gleichem Wortlaut mit anderer Revision.
  - Prüfung: review · Antwort mit neuerer eigener Eingabe und mit fremder Sicherungsrevision prüfen und Text sowie Revision vergleichen · manual

## Comments

28.12.2026 · Die Leitung hat die fehlende Sicherung in der unabhängigen Prüfung von [dateien/99](99-zurueckgenommene-aenderung-kommt-wieder.md) auf `b5de35f3aa` nachgestellt. Absturz und Neustart bleiben ungeprüft. Der Fehler bestand schon vor der Änderung für dateien/99.
