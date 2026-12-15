---
stage: build
---

# 32: Eigene Erkenntnis ins Feedback eines Entwurfs übernehmen

**What to build:** Aus ausgewählten Notizen eine eigene Erkenntnis formulieren und nur diesen Text an den aktiven Clickdummy-Stand übergeben.

**Type:** task

**Blocked by:** 31

**Status:** ready-for-agent

Plan: [Research im Studio](../specs/research-im-studio.md) · [Entscheidungen](../spec.md) A7, A8 · R1, R2, R4, R6 · [Klickweg](../prototype/akteure/clickdummy.html#journey)

Technischer Einstieg ist `src/renderer/src/stores/studio-ideas.ts` im Stand von Ticket 28. Keine automatische Ableitung aus Rohtext. Keine Abhängigkeit von einer Clusteransicht.

## Abnahmekriterien

- [ ] Eine oder mehrere Notizen aus dem Pool auswählen und dazu einen eigenen, nicht leeren Text festhalten. Erkenntnis und Kennungen der Quellen bleiben lokal und sind nach Neustart wieder auffindbar.
- [ ] Der Wortlaut der Quellen bleibt unverändert. Im Detail sind Erkenntnis und Originale getrennt gekennzeichnet. Dieselbe über mehrere Personas verknüpfte Quelle erscheint einmal.
- [ ] Die Übergabe zeigt den Namen der Idee, Version und den exakten Text. Bei einer offenen v1 mit bestehendem Feedback ergänzt die Bestätigung nur die Erkenntnis nach einem Zeilenumbruch und führt zum editierbaren Entwurf zurück.
- [ ] Abbruch, Wechsel der Zielversion, fehlende Zielversion, laufende Generierung oder Überschreitung der 4.000 Zeichen verändern kein Feedback. Bei exakt 4.000 Zeichen einschließlich Trennzeichen gelingt die Übernahme.
- [ ] Die Übernahme startet keine Generierung. Nach der regulären Freigabe aus Ticket 28 erhält der Anbieter nur das bearbeitete Feedback im üblichen Versionsauftrag. Ein eindeutiger Marker ausschließlich in der Quelle fehlt in Anfrage und Versionsdatei.
- [ ] Ein Electron-Test mit Ersatzanbieter führt von B-02 über v1 zu v2. Bei verweigerter Freigabe bleibt v1 spielbar und das ergänzte Feedback erhalten.

## Comments

15.12.2026 · Übergabe an den Autopilot nach Prüfung von Umfang, Abhängigkeiten und Abnahmekriterien. Referenz für den Entwurf ist der Clickdummy bei `a092c22d9`.

15.12.2026 · `abd059216`, `7e3b5af0b`, `591a98b2e`. 37 gezielte Tests bestanden. · gebaut in Welle 3, Prüfung am Ende.
