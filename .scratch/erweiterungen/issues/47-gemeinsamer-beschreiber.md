# 47: Beschreiber, Verträge und Schalter zusammenführen

**What to build:** Ein gemeinsamer Beschreiber verbindet deklarierte Ereignisse, Fähigkeiten, Abhängigkeiten, Schalter und Eingriffe.

**Type:** task

**Plan:** [Umsetzungsplan · C](../../architecture/specs/plugin-app-core.md#c-gemeinsamer-stand) · [Review · Integration](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** prozesse-und-zusammenbau/14, 25, 37

**Status:** needs-triage

## Umfang

Gemeinsamer Integrationsstand aus #288 und #289. Auf dem vereinbarten Integrationsstand die Daten aus src/shared/plugins, die Manifestprüfung, die IPC-Verträge und die öffentlichen Typen zusammenführen. Adapter für bisherige Aufrufer im selben Schritt erhalten. Die weitere Ausführung bleibt bei 48 und 49.

## Abnahmekriterien

- [ ] Das Register prüft die Vollständigkeit der Haupt- und Renderer-Teile nach ID. Unbekannte oder doppelte Anbieter ergeben feste Fehler.
  - Prüfung: review · Ein fehlender Teil scheitert beim Typcheck und eine doppelte Kennung beim Einlesen. · manual
- [ ] Eine feste Erweiterung hat keinen Nutzerschalter. Für umschaltbare Erweiterungen gilt die Vorgabe bis zu einer ausdrücklichen Wahl.
  - Prüfung: review · Git bleibt fest, eine optionale Erweiterung lässt sich abschalten. Widersprüchliche Beschreiber werden abgelehnt. · manual
- [ ] Für Ereignisse, Fähigkeiten und Eingriffe stimmen Laufzeitschemas, generierte Typen und Dokumentation überein.
  - Prüfung: review · Aus demselben Beschreiber werden beide Seiten erfolgreich geprüft. Kein internes App-Objekt erscheint im öffentlichen Typenpaket. · manual

## Comments

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
