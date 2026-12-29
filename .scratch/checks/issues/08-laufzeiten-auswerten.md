# 08: Laufzeiten auswerten

**What to build:** Der Nutzer sieht zu jedem Check, wie lange er dauert, wie sich das entwickelt und wie oft er durchfällt.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 03, 07

**Status:** ready-for-agent

## Hinweise

- Aufbau nach dem abgenommenen Clickdummy aus 03.

## Abnahmekriterien

- [ ] Je Check stehen letzte, typische (Median) und längste Laufzeit, Zahl der Läufe und Anteil der durchgefallenen, mit wählbarem Zeitraum.
  - Prüfung: standard · Unit- und Komponententest · manual
- [ ] Ein Verlauf zeigt, ab welchem Commit ein Check langsamer wurde.
  - Prüfung: standard · Komponententest · manual
- [ ] Eine Gruppe zeigt den Anteil jedes Checks an ihrer Laufzeit.
  - Prüfung: standard · Komponententest · manual
- [ ] Ein Agent liest dieselben Werte über `checks.metrics`; Ansicht und Operation rechnen nicht getrennt.
  - Prüfung: standard · Unit-Test · manual
- [ ] Abgebrochene Läufe und Läufe mit Zeitüberschreitung verfälschen die typische Laufzeit nicht und stehen getrennt.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
