# 38: Katalog der Vorlagenvariablen in den Einstellungen

**What to build:** Der abgenommene Clickdummy als Reiter „Variablen“ in Einstellungen › Workflow › Vorlagen: der Katalog liest das Verzeichnis, Beispielwerte kommen aus der aktuellen Umgebung über den Vertrag.

**Type:** task

**Blocked by:** 34, 36, 37

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`; eine neue Variable im Verzeichnis erscheint ohne Änderung der Oberfläche.
  - Prüfung: standard · Komponententest mit einer Test-Variable · manual
- [ ] Beispielwerte aus der aktuellen Umgebung, nur lesend; ohne Kontext leer.
  - Prüfung: standard · Komponententest mit der Fake-API · manual
- [ ] Der Entwurf einer Vorlage markiert unbekannte Variablen als Wort „unbekannt“.
  - Prüfung: standard · Komponententest · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio

## Comments
