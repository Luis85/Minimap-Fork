---
stage: refine
---

# 99: Der Haupt-Teil einer Erweiterung liest ihr eigenes Geheimnis

**What to build:** Der Haupt-Teil einer Erweiterung bekommt den Wert eines Geheimnisses, das ihr Manifest nennt und der Nutzer gesetzt hat, über einen eigenen Aufruf. Bisher erfährt sie nur, ob es gesetzt ist.

**Type:** task

**Blocked by:** 52, 62

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 134, 349

Heute teilen sich alle Haupt-Teile einen Prozess und eine Verbindung. Eine Erweiterung könnte darüber das Geheimnis einer anderen holen; darum verlangt E349 zuerst eine eigene Verbindung je Instanz.

## Abnahmekriterien

- [ ] Ein eigener Aufruf gibt dem Haupt-Teil den Wert seines eigenen Geheimnisses; `settings.get` und der Fenster-Teil bekommen weiter nur „gesetzt“ oder „nicht gesetzt“.
  - Prüfung: critical · Test der Route je Teil · manual
- [ ] Der Kern erkennt die Instanz an ihrer eigenen Verbindung, nie an einer Angabe im Aufruf. Eine andere Erweiterung im selben Host, auch eine mit derselben `id` aus einem Projekt, bekommt einen geschlossenen Grund.
  - Prüfung: critical · Test mit zwei Instanzen im echten Host · manual
- [ ] Die Vertrauensfrage nennt den Aufruf. Kommt er mit einer neuen Fassung dazu, fragt Minimap neu; ohne Antwort liest die Erweiterung nichts.
  - Prüfung: critical · Test mit einer Fassung ohne und einer mit dem Aufruf · manual
- [ ] Der Wert steht in keinem Protokoll, Journal, Ereignis und keiner Fehlermeldung.
  - Prüfung: critical · Test sucht den Wert in allen vier · manual

## Comments

- 2026-12-27: Angelegt nach E349, aus der Frage in 52.
