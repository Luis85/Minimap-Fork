# 01: Nutzen und Eignung von OpenTelemetry klären

**What to build:** Eine belegte Empfehlung, ob und wofür Minimap OpenTelemetry nutzen soll, damit der Nutzer über das Vorhaben entscheiden kann.

**Type:** research

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Kandidaten K0 bis K3. Ergebnis unter `../research/nutzen-und-eignung/`, Kurzfassung hier unter `## Answer`.

## Fragen

1. **Problem:** Welche Fragen von Nutzern bleiben heute offen, weil Daten fehlen? Zum Beispiel: Woran hängt ein Lauf, was war teuer, was schlug fehl?
2. **Angebot der Agenten:** Welche Telemetrie liefern Claude Code, Codex, Gemini und Ollama heute, in welchem Format und wie stabil? Was muss der Nutzer dafür einschalten?
3. **Mehrwert:** Was davon wissen Transkripte, Kostenbuch und Systemmonitor noch nicht?
4. **Eignung:** Wie reif sind die Konventionen von OpenTelemetry für KI-Agenten? Was kosten Empfänger oder SDK in einer Electron-App an Speicher, Paketgröße und Pflege?
5. **Vertrauen:** Welche Inhalte könnten in der Telemetrie stehen, und wie bleiben sie auf dem Rechner?
6. **Andere:** Wie nutzen vergleichbare Werkzeuge OpenTelemetry, und wer hat etwas davon: einzelne Entwickler oder erst Teams?

## Abnahmekriterien

- [ ] Jede der sechs Fragen ist beantwortet oder ausdrücklich als „unbekannt“ gekennzeichnet; Aussagen über Anbieter und Standard nennen Quelle und Abrufdatum.
  - Prüfung: review · Ergebnis gegen die Fragen lesen · manual
- [ ] Eine Tabelle stellt K0 bis K3 gegenüber: Nutzen, für wen, Aufwand, Risiko, Widerspruch zu bestehenden Entscheidungen.
  - Prüfung: review · Tabelle lesen · manual
- [ ] Für mindestens einen Agenten ist mit synthetischen Daten geprüft, was tatsächlich ankommt, in einer Wegwerf-Umgebung und ohne Änderung an der Konfiguration des Nutzers; sonst steht der Grund da, warum nicht.
  - Prüfung: review · Befehl, Version und Ausgabe im Ergebnis · manual
- [ ] Eine Empfehlung (bauen, kleiner anfangen, zurückstellen oder lassen) mit Begründung, Sicherheit der Aussage und dem kleinsten sinnvollen ersten Schritt.
  - Prüfung: review · Entscheidung durch den Nutzer · manual

## Comments
