# 125: Nach dem Neustart ersetzt eine Notiz einen inzwischen geänderten Titel

**What to build:** Ein Fenster bestätigt den Titel A. Die Antwort bleibt aus. Jemand ändert den Titel wieder auf den ursprünglichen Wortlaut S. Nach dem Wiederöffnen bearbeiten zwei Fenster denselben gesicherten Entwurf. Das eine sichert darin B. Das andere legt nur eine Notiz an und bestätigt. Im Arbeitsstand ersetzt A den inzwischen bestätigten Titel S. Der Entwurf B bleibt erhalten.

**Type:** bug

**Status:** needs-triage

## Was passiert

Ein Fenster bestätigt den Titel A. Die Antwort bleibt aus. Jemand ändert den Titel wieder auf den ursprünglichen Wortlaut S. Nach dem Wiederöffnen bearbeiten zwei Fenster denselben gesicherten Entwurf. Das eine sichert darin B. Das andere legt nur eine Notiz an und bestätigt. Im Arbeitsstand ersetzt A den inzwischen bestätigten Titel S. Der Entwurf B bleibt erhalten.

## Was passieren sollte

Eine zwischenzeitliche Bearbeitung einer Notiz darf eine bereits bestätigte Titeländerung nicht erneut ausführen. Hat der Nutzer den Titel selbst geändert, muss er einen Konflikt mit einer fremden Änderung entscheiden können.

## Schritte zum Nachstellen

1. Einen Arbeitsstand mit Titel S in Revision 1 anlegen. Den Entwurf A sichern und bestätigen. Der Bestand schreibt A in Revision 2. Nur die Antwort auf die Bestätigung unterdrücken. Die lokale Sicherung abwarten.
2. Den Titel in einem anderen Vorgang von A auf S ändern und als Revision 3 bestätigen.
3. Den gesicherten Entwurf A in zwei neuen Fensterzuständen öffnen. Rechts den Entwurf auf B umbenennen und die Sicherung abwarten.
4. Links eine Notiz X anlegen. Das Fenster sichert sie wegen der belegten Zeile unter eigener Kennung. Den Titel nicht bearbeiten.
5. Links bestätigen. Als zweite Variante X vorher wieder entfernen. Beide Male steht A in Revision 4 ohne Konflikt. Die Zeile mit B bleibt bestehen.

## Abnahmekriterien

- [ ] Ein Regressionstest stellt den Fehler vor der Änderung nach und schlägt fehl. Nach der Korrektur besteht der Test, und die Schritte oben zeigen den Fehler nicht mehr. Die neue Notiz bleibt erhalten. Der inzwischen bestätigte Titel S bleibt unverändert. Der fremde Entwurf B bleibt offen.
  - Prüfung: review · Zwei Fensterzustände mit demselben SQLite-Bestand nach den Schritten oben. Vor der Änderung rot, danach grün · manual
- [ ] Wer die neue Notiz vor der Bestätigung wieder entfernt, erzeugt dadurch keine weitere Revision mit Titel A.
  - Prüfung: review · Nach dem Entfernen von X bleibt S in Revision 3 und der Entwurf B bleibt offen · manual
- [ ] Eine eigene weitere Änderung am Titel geht nicht verloren und ersetzt keine abweichende fremde Änderung ohne Rückfrage.
  - Prüfung: review · Links den Titel bewusst ändern und die Entscheidung über beide Fassungen prüfen · manual

## Comments

- 28.12.2026 · Gegenprobe zu [121](121-vorgangsrevision-nach-verlorener-antwort.md) und [124](124-gleichlautende-neuere-sicherung-nach-zwei-fehlenden-antworten.md). Hier fehlt nur eine Antwort. Nach dem Wiederöffnen wird der Entwurf vor dem Bestätigen weiterbearbeitet. Die belegte Zeile führt zu einem neuen Vorgang. Die Anmeldung und die Rechte bleiben gleich.
- Beide Varianten sind unter Linux einzeln auf der gemeinsamen Grundlage `5cb9607a57`, nach 120 und nach 121 reproduzierbar. Erwartet war S, gelesen wurde A in Revision 4 ohne Konflikt. Geprüft mit den Stores des Fensters und SQLite. Die Probe ersetzt den Fensterzugriff auf den Hauptprozess und erzeugt neue Fensterzustände im selben Prozess. Ein vollständiger Neustart der App ist offen.
- 29.12.2026 · Kommt die Notiz schon **vor** dem Neustart hinzu, trägt der Entwurf beim Öffnen bereits eine neue Vorgangs-ID. Diesen Altbestand behandelt [126](126-weiterbearbeiteter-entwurf-nach-verlorener-bestaetigung.md) nach 0.1.0.
