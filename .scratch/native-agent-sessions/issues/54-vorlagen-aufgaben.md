---
stage: build
---

# 54: M15 · Vorlagen, Aufgaben und Freigabeoberfläche gestalten

**What to build:** Sechs Vorlagen mit elf fachlichen Abschnittsarten und anpassbarer Struktur anbieten.

**Type:** task

**Blocked by:** 53

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede Vorlage aus der Spezifikation anlegen. Umbenennen, Verschieben, Ausblenden und Wiedereinblenden erhalten Identität, Inhalt und Rechte nach Neustart.
- [ ] Neue eigene Abschnitte beginnen privat ohne Automatik. Zugriff, Bestätigung, Grundkontext und Export separat konfigurieren. Bearbeiten entfernt kein Häkchen automatisch.
- [ ] Ohne Aufgaben erscheint „Noch keine Aufgaben“ ohne Balken. Im bearbeitbaren Stand erste Aufgabe aus dem rechten Bereich anlegen. Zähler und optionale Priorität stimmen danach.
- [ ] Sessionfreigaben und dauerhafte Leserechte je Konto anzeigen und einzeln widerrufen. Bestätigungsregeln und Abschnittsrechte bleiben getrennt.
- [ ] Kurzfortschritt aus bestätigten Daten ableiten. Eine erledigte Aufgabe verschiebt kein Board-Ticket. Änderungen an Vorlagen lassen bestehende Stände unverändert.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D03, D16, D17, D20, D21, D34, D35, D42](../specs/m15-entscheidungen.md) · Dachkriterien 39.19, 39.20, 39.21

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 5 (c6ce9d3c6 bis af5230ab1), Prüfung am Ende. Aufgaben aus dem rechten Bereich werden sofort bestätigt. Dauerrechte sind nur über den Bestand belegt, weil die Route keine erteilt. Journeys „arbeitsstand-aufgaben“ und „arbeitsstand-ueber-neustart“ laufen erst in der Gesamtprüfung.
