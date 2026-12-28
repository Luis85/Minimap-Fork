---
stage: refine
---

# 97: Eine Hauptsession orchestriert mehrere weitere Sessions

**What to build:** Eine Session kann als Hauptsession mehrere weitere Sessions führen: starten, beauftragen, ihren Stand und ihre Ergebnisse lesen, nachfragen und beenden. Der Nutzer sieht die Gruppe und kann sie jederzeit anhalten.

**Type:** task

**Blocked by:** 86, 121

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 30, 49, 50, 90, 341 bis 345, 371, 379, 383

Der Nutzer hat am 27. Dezember 2026 entschieden, dass Minimap dieses Muster unterstützt und dass Agenten auch an die Session schreiben dürfen, die er gerade ansieht (E341). Bausteine gibt es: die Post zwischen Sessions (`src/main/sessions/mail-*.ts`), Unter-Sessions mit Herkunft (`native-team.ts`) und den Strom der Sessions am Tor (`sessions.watch`). Heute begrenzt die Post eine Session auf zehn Nachrichten und drei Starts in acht Stunden an einzeln freigegebene Ziele. Das reicht für eine Rückfrage, nicht für das Führen mehrerer Sessions. Mit „Orchestrator“ meint das Glossar die Session des Autopiloten an einem Ticket; hier heißt es darum Hauptsession.

## Entschieden

- **Freigabe (E342):** Der Nutzer macht eine Session einmal zur Hauptsession. Sie führt, was sie selbst startet; schon laufende Sessions gibt er einzeln dazu frei, auch die gerade angesehene.
- **Grenze (E343):** höchstens fünf zugleich, einstellbar bis zehn, mit einer freiwilligen Obergrenze für die Kosten der Gruppe, ohne Vorgabe (E379).
- **Rückfragen (E344):** Aufträge und Berichte sind kein Gespräch mit begrenzten Zügen.
- **Terminal-Sessions (E345):** zuerst nur native Sessions.

## Abnahmekriterien

- [ ] Nur der Mensch macht eine Session zur Hauptsession und nimmt es zurück. Ohne das darf sie keine andere führen; eine laufende Session führt sie erst nach seiner Freigabe (E342).
  - Prüfung: critical · Test je Art von Aufrufer; Test mit nicht freigegebener Session · manual
- [ ] Über der Zahl (fünf, höchstens zehn) oder, wenn gesetzt, der Kostengrenze der Gruppe (E379) startet nichts, mit einem geschlossenen Grund; Laufendes läuft weiter (E343).
  - Prüfung: critical · Test mit erreichter Zahl und erreichten Kosten · manual
- [ ] Eine geführte Session hat nie mehr Rechte als ihre Hauptsession und keine ohne Aufsicht; ändert der Nutzer das Profil der Hauptsession, gilt für neue Aufträge das kleinere.
  - Prüfung: critical · Test je Profil und Wechsel · manual
- [ ] Geführte Sessions führen selbst keine weiteren, solange das Profil es nicht erlaubt (Tiefe 1, E49).
  - Prüfung: critical · Test mit zweiter Ebene · manual
- [ ] Jeder Auftrag nennt die Hauptsession als Absender. Arbeitet das Ziel gerade, wartet der Auftrag wie in 86; nie schreiben zwei zugleich.
  - Prüfung: critical · Test mit beschäftigtem Ziel · manual
- [ ] Die Hauptsession erfährt ohne Abfragen im Takt, wenn eine geführte Session fertig ist, fragt oder scheitert, und liest dann ihr Ergebnis.
  - Prüfung: standard · Test über den Strom des Tors · manual
- [ ] Braucht eine geführte Session eine Freigabe, entscheidet der Mensch; die Hauptsession kann sie nicht erteilen.
  - Prüfung: critical · Test: Freigabe durch die Hauptsession wird abgewiesen · manual
- [ ] Der Nutzer sieht je Hauptsession ihre Sessions mit Status als Wort und hält alle mit einem Klick an. Entzieht er die Freigabe, verfallen wartende Aufträge; laufende laufen zu Ende.
  - Prüfung: critical · Komponententest; Test für Entzug und Anhalten · manual
- [ ] Endet die Arbeit der Hauptsession von selbst oder startet Minimap neu, laufen geführte Sessions weiter und bleiben ihr zugeordnet; niemand startet sie doppelt.
  - Prüfung: critical · Test mit Neustart · manual

## Comments

- 27.12.2026 · Angelegt nach der Entscheidung des Nutzers (im Chat der Leitung). Die vier offenen Fragen hat er am selben Tag beantwortet (E342 bis E345).
- 2026-12-28 (Schnitt zu Paket 20): Geführte Sessions sind Kinder (E383): Hält der Nutzer die Hauptsession an, halten sie mit an (121). Nur wenn ihre Arbeit von selbst endet, arbeiten sie zu Ende.
