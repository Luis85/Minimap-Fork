---
stage: build
---

# 36: Persona-Entwürfe freigeben, vergleichen und wieder aufgreifen

**What to build:** Die kreative Leitung arbeitet lokal an einer neuen Persona-Fassung. Erst ihre Freigabe veröffentlicht Profil, Annahme, Vertrauensgrad und Entscheidungsgrund im Projekt.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

Plan: [A10 und A11](../spec.md) · [R1–R3 und R6](../specs/research-im-studio.md) · [Versionsvergleich](../prototype/produktstudio-gesamt/clickdummy.html#freigabe)

Den Speicherweg aus 30 um eine abwärts lesbare Historie je stabiler Persona-ID erweitern. Ein altes Profil ohne Historie zählt als v1 mit offenem Vertrauen. Keine erfundene Begründung und kein Schreiben beim Lesen. Beim nächsten Freigeben den bisherigen Stand erhalten. Änderungen einer bereits geladenen Projektdatei vor dem Schreiben erkennen. Diese Ausbaustufe funktioniert ohne Modellaufruf.

## Abnahmekriterien

- [ ] Ein über 30 angelegtes Profil bleibt mit gleicher ID und den lokalen Zuordnungen aus 31 erreichbar. Öffnen und Verwerfen verändern die Projektdatei nicht.
- [ ] Änderungen an Name, Rolle, Ziel, Arbeitsbedingungen oder Annahme bleiben bis zur Freigabe im lokalen Entwurf. Die aktive Version bleibt währenddessen nutzbar.
- [ ] Vor der Freigabe sieht die Person die geteilten Felder und wählt den Vertrauensgrad Offen, Gering, Mittel oder Hoch. Ein leerer oder nur aus Leerzeichen bestehender Entscheidungsgrund verhindert die Freigabe.
- [ ] Freigeben erzeugt genau eine neue Version mit Bezug auf den Ausgangsstand. Vergleich zweier Stände zeigt geänderte Felder zuerst. Eine Wiederherstellung von v1 nach v2 erzeugt erst bei Freigabe v3 und lässt v1 und v2 unverändert.
- [ ] Eine zweite lokale App-Ablage mit demselben Projekt zeigt die freigegebenen Stände einschließlich Vertrauensgrad und Grund. Testmarker aus Rohnotizen, Quellverweisen oder offenen Entwürfen fehlen in den Projektdateien.
- [ ] Bei einem Schreibkonflikt bleibt die fremde Fassung erhalten, der eigene Entwurf bleibt lokal verfügbar. Ein Test deckt die Wiederholung der Freigabe und einen Umgebungswechsel ab.

## Comments

15.12.2026 · Übergabe an den Autopilot. Die Auswahl zwischen KI-Vorschlägen ist kein Bestandteil dieses Tickets.

15.12.2026 · `1ba1007be`, `7e38a37c5`, `ea8c97d41`. 22 gezielte Tests bestanden. · gebaut in Welle 3, Prüfung am Ende.
