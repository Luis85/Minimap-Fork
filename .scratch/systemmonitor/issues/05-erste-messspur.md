---
stage: build
---

# 05: Erste Messspur vom Kern bis zur Anzeige

**What to build:** Das eingebaute Monitor-Plugin zeigt pro sichtbarer Messung die Gesamtdauer und die parallelen Schritte zum Lesen von Terminalbäumen und Systemprozessen. Die technische Spur erhält Stufe, Status und zusammengehörige Kennungen.

**Type:** task

**Plan:** [Diagnostik, Entscheidungen 1–7](../specs/diagnostik.md) · [Schichten](../../../docs/howto/architektur-einstieg.md)

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Messlogik ist von Abo und Fensterscope getrennt. Der Hauptschritt und beide Teilschritte tragen dieselbe Ablaufkennung und eindeutige Schrittkennungen.
  - Prüfung: review · Eine kontrollierte Uhr belegt parallele Zeiten. Die Gesamtdauer ist die vergangene Zeit und keine Summe. · manual
- [ ] Ein optionaler, schemageprüfter Zusatz zeigt den Durchlauf ohne Nutzdaten. Ältere Stände ohne Zusatz bleiben lesbar.
  - Prüfung: critical · Ein Stand mit fehlender Prozessliste zeigt nicht verfügbar. Freie Zusatzfelder werden vom Diagnoseschema verworfen. · manual
- [ ] Die Ansicht ist lesend und zweisprachig. Sie erzeugt keine weitere Messschleife und schreibt die Messwerte nicht auf die Platte.
  - Prüfung: review · Bei unsichtbarem Fenster oder nach Abmeldung startet keine weitere Messung. Beim Öffnen sind Dauer und Ergebnis sichtbar. · studio

## Comments

21.12.2026 · Lokaler Umsetzungsschnitt für die erste sichtbare Messspur. Keine neue Freigabe für fremde Erweiterungen.

21.12.2026 · 7da1f3712 trennt Messung und Abo. a181c2037 ergänzt Messzeitpunkt und Diagnoseausfall ohne Wiederholung der fachlichen Operation. 58 gezielte Tests bestanden. In der Live-App mit leerem Testordner drei Schritte und eine Ablaufkennung gesehen. Fehlende Prozessliste unter Windows zeigt „nicht verfügbar“. Die Erweiterung auf andere Quellen folgt in 06–10. Die abschließende Prüfung am PR steht noch aus.
