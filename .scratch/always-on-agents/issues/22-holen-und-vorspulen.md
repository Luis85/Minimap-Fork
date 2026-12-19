# 22: Holen und Vorspulen

**What to build:** Solange der Autopilot an ist, holt Minimap im lokal eingestellten Intervall und vor jedem Abholen und spult den sauberen Hauptordner auf seinen Upstream vor; ohne gelungenes Holen holt der Wächter nichts.

**Type:** task

**Status:** needs-triage

Plan: [specs/rechneruebergreifend.md](../specs/rechneruebergreifend.md), Q88, Q89, Q94, Q97, Q107; ADR 0029.

## Offene Entscheidung

Ordner ohne Remote oder ohne Upstream: Nach Q107 holte der Wächter dort nie etwas ab, anders als heute.

## Abnahmekriterien

- [ ] Git-Port mit benannten Operationen `fetch` (Remote des Upstreams) und `merge --ff-only` auf den Upstream; kein freier Befehl, Fehler als geschlossene Gründe.
  - Prüfung: standard · Port-Konformität mit Fake und echtem Git im Temp-Repo · manual
- [ ] Lokale Einstellung Holintervall (ab Werk aus, eingeschaltet 5 Minuten); geholt wird nur bei eingeschaltetem Autopilot.
  - Prüfung: standard · Unit-Test des Zeitplans mit falscher Uhr · manual
- [ ] Vorspulen nur bei sauberem Hauptordner; sonst Grund *ungespeicherte Änderungen* bzw. *auseinandergelaufen* im Zustand, Ordner unverändert, Autopilot arbeitet weiter.
  - Prüfung: review · Integrationstest mit echtem Git: sauber, geändert, auseinandergelaufen · manual
- [ ] Vor jedem Abholen ein Holen; scheitert es, kein Start und Zustand *offline*; laufende Sessions unberührt.
  - Prüfung: standard · Unit-Test des Wächters mit scheiterndem Fake · manual
- [ ] Wörter in beiden Katalogen; Verweis auf ADR 0029 in ADR 0017, 0022 und 0025; `PRODUCT.md` („no fetch in the background“) nennt die Ausnahme; Glossar *Autopilot* (Auswahl jetzt im Repo) und *Wächter* (auch ohne Fenster) nachgezogen.
  - Prüfung: standard · Kataloge vollständig · manual

## Comments
