# 116: Die Oberfläche sagt „arbeitet“, „wartet“ oder „ruht“

**What to build:** Fenster und Handy zeigen für einen Chat dieselben drei Wörter wie das Zielbild. „Beendet“ und „fortsetzbar“ stehen nicht mehr nebeneinander.

**Type:** task

**Blocked by:** 115

**Status:** needs-info — wartet auf den Entwurf der UX, die pausiert

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 5 · Entscheidungen 365, 374

**Anforderungen:** A2, A9

**Entwurf:** Der Entwurf kommt vom UX Designer, bevor gebaut wird.

Das Glossar führt unter **Status** vier Wörter: braucht dich, frei, läuft, beendet. ADR 0066 und **Chat** im Glossar nennen drei: arbeitet, wartet, ruht. „Läuft“ wird „arbeitet“ und „braucht dich“ wird „wartet“. „Frei“ und „beendet“ werden „ruht“; ein Prozess, der nur wartet, ändert daran nichts. „Frei“ steht in der Reihenfolge heute an zweiter Stelle (`sessionRank` in `src/shared/session.ts`); wie ein neues, ungelesenes Ergebnis sichtbar bleibt, zeigt der Entwurf.

Betroffen sind `src/shared/i18n/de/status.ts` und `en/status.ts`, Liste, Raster, Umschalter, Filter, Zähler, Startseite, Archiv, Benachrichtigungen, Tray und die Handyseite (`src/shared/remote/rows.ts`).

## Abnahmekriterien

- [ ] Jede Stelle, die den Zustand eines Chats zeigt, nimmt das Wort aus derselben Quelle. „Beendet“ steht nur noch an Shells, Workflow-Läufen und anderen Dingen, die wirklich enden.
  - Prüfung: standard · Suche nach dem alten Wort; Komponententests · manual
- [ ] Zustand steht immer auch als Wort, in Deutsch und Englisch, im Fenster und am Handy gleich.
  - Prüfung: review · Live-Prüfung in beiden Sprachen und am Handy · manual
- [ ] Gespeicherte Filter und Sortierungen mit den alten Wörtern wirken sinngemäß weiter; nach dem Rückweg liest die ältere App sie.
  - Prüfung: standard · Test mit gespeicherter Wahl der Vorversion · manual
- [ ] Reihenfolge und Zähler folgen dem Entwurf. Ein Chat, der auf den Nutzer wartet, steht immer zuerst.
  - Prüfung: standard · Test der Reihenfolge · manual
- [ ] Das Glossar (Status, Ort, Fortsetzen, Chat) und `docs/` nennen die neuen Wörter.
  - Prüfung: review · Dokumente im Diff · manual

## Comments

- 2026-12-28 (Entwurf des Session-Dienstes): Die Frage zu „frei“ beantwortet ADR 0066 (Architekt). Das Ticket besteht aus neuen Wörtern und parkt darum, bis die UX weitermacht; kein anderes wartet darauf.

- 2026-12-28, neue Festlegung des Nutzers (gegenüber Factory Remote Control, remote-control/346), gebaut nach dem ersten Release: „Eine Session sollte im status waiting sein wenn der user die letzte nachricht gelesen hat und es nichts weiter zu tun gibt. Der status ist dann grau. Ready ist wenn der User die letzte Antwort noch nicht gelesen hat.“ Damit: braucht dich (gelb), läuft (blau), bereit (grün, ungelesen), wartet (grau, gelesen), beendet. Das ersetzt die Wörter aus E365 und E374; dieses Ticket, ADR 0066 und das Glossar werden vor dem Bau zusammen nachgezogen. Zu klären: was als gelesen gilt.
- 2026-12-28, Zuordnung des Solution Architekten für den Nachtrag zu ADR 0066: arbeitet → läuft; Frage oder Freigabe offen → braucht dich; ruht und ungelesen → bereit; ruht und gelesen → wartet; unklar → unklar; archiviert → archiviert. „Gelesen“ ist eine Angabe des Nutzers neben der Session, einmal für alle Geräte; Agenten sehen nur „ruht“. „Beendet“ gibt es für einen Chat nicht mehr. Im ADR und im Code andere Wörter als in der Oberfläche, weil „wartet“ seine Bedeutung dreht. Offen beim Nutzer: ob „unklar“ unter „braucht dich“ steht (Empfehlung ja). Gemeinsam mit remote-control/346, nicht doppelt bauen.
