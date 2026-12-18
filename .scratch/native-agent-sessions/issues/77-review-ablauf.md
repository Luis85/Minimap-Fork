---
stage: build
---

# 77: M15 · Prüfserie, Prüfchat und Nacharbeit im Arbeitsstand fortführen

**What to build:** Die bestehenden Abläufe für geführte Prüfung, Serien, Notizen und Einzelentscheidungen aus dem neuen Einstieg verwenden.

**Type:** task

**Blocked by:** 62, 76

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Einzelaufruf startet oder ersetzt keine Prüfserie. Die explizite Auswahl enthält nur passende offene Tickets. Pause und Fortsetzen erhalten Prüfpunkt, Diff, Leseposition und Notizentwurf im selben Fenster.
- [ ] Nur im ausdrücklich laufenden Serienablauf führt das Urteil zum nächsten Ticket. Keine gemeinsame Freigabe. Vom Backlog und von zwei Arbeitsständen aus ist dasselbe Ergebnis sichtbar. Keine automatische Änderung an Arbeitsstand, Agentenrechten oder Git.
- [ ] Bei Kontowechsel, geändertem Patch, unbekannter Basis und Nacharbeit den bisherigen Prüfstand nicht als aktuellen Nachweis ausgeben. Die vorhandenen Abnahmesperren gelten auch für den M15-Einstieg.
- [ ] Der Prüfchat verwendet die gemeinsame rechte Fläche. Beim Schließen kehren vorheriger Inhalt, Fokus und Entwurf zurück. Zwei Tickets mit derselben Nummer und ein nativer Chat behalten getrennte Nachrichten und Identitäten.
- [ ] Eine Notiz bleibt lokal und verweist auf Prüfpunkt und Fassung. Erst ausdrückliches Senden kontaktiert einen Agenten. Bei Rückgabe den ausgewählten Chatstand und die Herkunft der Notizen prüfen. Kein ungefragtes Kopieren aus privaten Arbeitsständen.

- [ ] D52 · Eine Serie bei A pausieren und B separat abnehmen oder zurückgeben. B entfällt in der Serie, die Oberfläche kehrt zum Aufrufer zurück. A bleibt samt Punkt und Entwurf pausiert, bis der Nutzer die Serie fortsetzt. Die letzte Einzelentscheidung hinterlässt keine leere fortsetzbare Serie.
- [ ] D53 · Beim Rückweg aus dem Prüfchat den vorherigen Inhalt nach aktueller Fensterbreite zeigen oder einklappen. Prüfchat und native Session behalten getrennte Entwürfe. Der Schalter öffnet den richtigen Entwurf.

## Comments

Welle 3 · [Abstimmung zu PR #68](../specs/m15-reviews.md) · [Prüfplan](../specs/m15-plan.md). Nachweise mit Rückkehr zum Ursprung, schmalem Fenster, Tastatur, fehlendem Zugriff und ungespeicherten Entwürfen.

17.12.2026 · Im Umsetzungslauf `feature/m15-arbeitsstaende` zurückgestellt: braucht den Prüffluss aus PR #68, der noch offen ist. [Lauf](../specs/m15-lauf.md).

18.12.2026 · Nicht mehr zurückgestellt: PR #68 ist in `main` (6b987b634), `main` ist in `feature/m15-arbeitsstaende` gemergt. Freigegeben im Lauf.

18.12.2026 · Gebaut in Welle 9 (b00de45c7, 4cd1663eb, Merge 9c074abf5), Prüfung am Ende. Offen: Kontowechsel nirgends modelliert (Kriterium 3); native Chatseite von Kriterium 4 ohne Test. Geändertes Backlog-Verhalten aus #68: Pause/Fortsetzen der Führung setzt die Serie nicht mehr fort, „Serie schließen“ führt zum Aufrufer – in der Gesamtprüfung bewerten. Prüfchat-Threads nur je Ticketpfad, nicht je Projekt.
