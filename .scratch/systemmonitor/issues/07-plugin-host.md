# 07: Diagnose für Erweiterungen an den Host anschließen

**What to build:** Eine Erweiterung erhält über den eigenen Kontext typisierte Messoperationen. Der Host ergänzt die tatsächliche Identität und prüft das Ziel. Der bestehende ExtensionLogger bleibt kompatibel.

**Type:** task

**Plan:** [Diagnostik, Entscheidungen 1–7](../specs/diagnostik.md) · [Schichten](../../../docs/howto/architektur-einstieg.md)

**Blocked by:** 06, erweiterungen/48, erweiterungen/51, prozesse-und-zusammenbau/15

**Status:** needs-triage

## Abnahmekriterien

- [ ] Freier Protokolltext wird nicht ungeprüft an den Monitor übertragen. Nur deklarierte Diagnosen sind in der Messansicht sichtbar.
  - Prüfung: review · Eine fremde Erweiterung darf weder Quellenkennung noch Zielordner übersteuern. · manual
- [ ] Für jede Instanz und Generation gelten eigene Budgets und Abmeldungen.
  - Prüfung: critical · Ein Neustart beendet offene Spannen nachvollziehbar. Ein spätes Ergebnis der alten Instanz ändert keine aktuelle Messung. · manual
- [ ] Der Hauptprozess verarbeitet bei deaktivierter Erweiterung oder entzogenem Recht keine weiteren Diagnosebeiträge dieser Instanz.
  - Prüfung: review · Zwei Ordner mit gleicher Plugin-ID behalten getrennte Spuren. Das Abmelden eines Ordners löscht keine fremden Abos. · manual

## Comments

#317 · [Interner Lebenszyklus für Plugin-Aktivitäten](../../../docs/howto/plugin-aktivitaet.md) in 0369001a7 mit Inbox und Canvas. Erfasst werden Anmeldungen im Studio. Eine öffentliche Diagnoseschnittstelle für Nutzer-Erweiterungen, deren Budgets und der Anschluss an Messspuren im Systemmonitor bleiben offen.

21.12.2026 · Folgeauftrag. Kein Netzwerkexport und kein Zugriff auf echte Nutzerdaten für die Prüfung.
