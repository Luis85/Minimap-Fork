# 60: Always-on und wiederkehrende Aufgaben

**What to build:** Wann darf ein Agent sein Backlog selbstständig abarbeiten und wie behält die Person den Überblick über wiederkehrende Aufgaben und ausgelassene Termine?

**Type:** prototype

**Status:** needs-info

[G22 und G23](../spec.md) · [KI-Profile](../../design-studio/prototype/produktstudio-gesamt/clickdummy.html#actors) · [Backlog](59-auftragsboard.md)

## Abnahmekriterien

- [ ] Always-on lässt sich pro Agent speichern und ausschalten. Neue Profile und Kopien starten im Versuch manuell.
- [ ] Pro Agent läuft höchstens ein Auftrag. Pausieren und Abschalten verhindern weitere automatische Starts. Die aktuelle Arbeit bleibt erhalten. Fachliche und technische Freigaben bleiben erforderlich.
- [ ] Über Direktchat → Backlog lassen sich Zeitpläne erstellen, prüfen, ändern, pausieren und löschen. Die Person sieht Rhythmus und nächste Fälligkeit in Ortszeit.
- [ ] Im Versuch sind Minuten, Stunden, tägliche Uhrzeiten und mehrere Wochentage auswählbar. Jede Fälligkeit erzeugt einen Auftrag oder erklärt im Verlauf, warum sie übersprungen wurde.
- [ ] Ohne Always-on kann die Person jeden Auftrag einzeln starten. Löschen eines Zeitplans entfernt keine schon angelegten Aufträge.

## Offene Entscheidungen

- Soll ein manueller Start nur den ersten Auftrag oder die ganze Warteschlange betreffen?
- Sind die Intervalle ausreichend? Was geschieht bei Überschneidungen, Zeitzonenwechsel, Ruhezustand und geschlossener App?
- Wie verhindert die App doppelte Starts bei mehreren Fenstern? Welche Projekt-, Kosten- und Laufzeitgrenzen gelten?

## Comments

16.12.2026 · Der Clickdummy speichert Profil und Zeitpläne lokal je Beispielprojekt und Agent. Offene Aufträge existieren nur im Tab. Die Probe überspringt Termine bei offenen Vorgängern und holt nach dem Neuladen keine verpassten Termine nach. „Termin simulieren“ erzeugt einen Probeauftrag ohne Verschiebung der regulären Fälligkeit. Keine Anbieteraufrufe und kein Hintergrunddienst.
