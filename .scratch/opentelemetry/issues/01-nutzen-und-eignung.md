---
stage: "verify"
---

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

- [x] Jede der sechs Fragen ist beantwortet oder ausdrücklich als „unbekannt“ gekennzeichnet; Aussagen über Anbieter und Standard nennen Quelle und Abrufdatum.
  - Prüfung: review · Ergebnis gegen die Fragen lesen · manual
- [x] Eine Tabelle stellt K0 bis K3 gegenüber: Nutzen, für wen, Aufwand, Risiko, Widerspruch zu bestehenden Entscheidungen.
  - Prüfung: review · Tabelle lesen · manual
- [x] Für mindestens einen Agenten ist mit synthetischen Daten geprüft, was tatsächlich ankommt, in einer Wegwerf-Umgebung und ohne Änderung an der Konfiguration des Nutzers; sonst steht der Grund da, warum nicht.
  - Prüfung: review · Befehl, Version und Ausgabe im Ergebnis · manual
- [x] Eine Empfehlung (bauen, kleiner anfangen, zurückstellen oder lassen) mit Begründung, Sicherheit der Aussage und dem kleinsten sinnvollen ersten Schritt.
  - Prüfung: review · Entscheidung durch den Nutzer · manual

## Answer

Stand 27. Dezember 2026, erste Runde. Ausführlich mit Vergleichstabelle, Versuch und Quellen: [Nutzen und Eignung](../research/nutzen-und-eignung/README.md).

**Vorläufige Empfehlung: zurückstellen (K0).** Die Entscheidung trifft der Nutzer.

- **Angebot:** Claude Code, Codex und Gemini CLI bieten OpenTelemetry, ab Werk ausgeschaltet. In Ollama habe ich keines gefunden. Minimap startet für Gemini aber `agy`; dessen Telemetrie ist unbekannt.
- **Mehrwert:** Bei Claude Code vor allem die Wartezeit auf Freigaben, die Zeit bis zum ersten Token und der Ablauf als Baum. Tokens, Kosten und Werkzeugfehler kennt Minimap schon.
- **Versuch:** Eine Überlastung (529) mit erfolgreicher Wiederholung stand im Transkript genauer als in der Telemetrie. Minimap liest diese Zeile heute nicht.
- **Widersprüche:** K1 gegen `kosten` und, über Dateien, ADR 0028; K3 gegen Entscheidung 4 in `diagnostik.md`.
- **Kleinster Schritt, ohne OpenTelemetry:** wiederholte Anfragen aus dem Transkript anzeigen.
- **Sicherheit:** hoch bei K2, mittel bei K1 und K3. Unbekannt bleiben unter anderem der Bedarf im Alltag, der Speicherbedarf und wie andere Werkzeuge es nutzen.

## Comments

27.12.2026 · Der Nutzer folgt der Empfehlung: OpenTelemetry ist zurückgestellt ([spec.md](../spec.md), Entscheidung 1).
