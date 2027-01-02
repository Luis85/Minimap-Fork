# 26: Anmeldekarte am Rechner

**What to build:** In Einstellungen und Startdialog meldet sich der Nutzer über eine Karte bei Claude und beim ChatGPT-Chat an, ohne ein Terminal sehen zu müssen.

**Type:** task

**Blocked by:** 25

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) D31 bis D33 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] „Mit Claude anmelden“ startet den Anmeldebefehl der CLI im Ordner des Kontos, ohne das Terminal zu zeigen. Die Karte nennt „wartet auf Browser“ und nach dem Ende den gelesenen Kontozustand.
  - Prüfung: review · Komponententest mit Fake-Befehl · studio
- [ ] „Code eingeben“ und nach einem Fehler „Terminal zeigen“ öffnen das echte Terminal desselben Laufs; ein zweiter Lauf startet dabei nicht.
  - Prüfung: review · Test: ein Prozess über den ganzen Ablauf · manual
- [ ] „Abbrechen“, Schließen und Fensterende beenden den Anmeldebefehl; es bleibt kein Prozess zurück.
  - Prüfung: review · Test des Lebenszyklus · manual
- [ ] Alle Anmeldearten, die die CLI anbietet, sind wählbar. Fehlt CLI oder Befehl, nennt die Karte den Grund.
  - Prüfung: standard · Test mit Fake-Hilfe · studio
- [ ] Minimap liest, speichert und protokolliert keine Ausgabe des Anmeldebefehls (D32).
  - Prüfung: critical · Review des Ablaufs und der Protokolle · manual
- [ ] Der ChatGPT-Chat nutzt dieselbe Karte mit seiner bestehenden Anmeldung. Chat und Codex-Terminal sind als zwei Karten unterscheidbar (D33).
  - Prüfung: standard · Komponententest · studio
- [ ] Im Startdialog bleiben alle Eingaben erhalten, und nach der Anmeldung ist „Starten“ frei (D15).
  - Prüfung: standard · Komponententest · studio

## Comments

2026-12-26: Beginnt nach der Abnahme von 25. Baut auf `useAccountLogin`, `AccountLogin.vue`, `AccountSignIn.vue` und `NativeStartAccess.vue` auf.

2026-12-26: Der [Clickdummy](../prototype/anmeldekarte/README.md) ist abgenommen, das Ticket ist frei zum Bauen.
