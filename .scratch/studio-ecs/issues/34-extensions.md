# 34: Nutzererweiterungen mit ECS verbinden

**What to build:** Das Erweiterungspaket erhält einen typisierten Adapter zum gemeinsamen Katalog. Registrierung und Datenzugriff sind getrennte Fähigkeiten.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 33

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine fremde Erweiterung definiert Prüfbedarf für Schritt und Ticket ohne Sonderfall im Kern. Ein zweiter Anbieter findet den Typ und kann erlaubte Daten lesen.
  - Prüfung: critical · Das zweite Modul erkennt die freigegebene Komponente · manual
- [ ] Abschalten trennt alle Abos und blendet Beiträge aus. Erneutes Laden erhält Daten ohne doppelte Systeme. Ein Hostabsturz bleibt auf den Host begrenzt.
  - Prüfung: critical · Nach erneutem Laden reagiert genau ein Listener · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Test mit zwei Erweiterungen, deaktiviertem Eigentümer und unerlaubtem Schreibversuch · manual

## Comments
