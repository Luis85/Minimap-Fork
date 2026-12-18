---
stage: build
---

# 72: M15 · Löschen und Rücksicherung absichern

**What to build:** Endgültiges Löschen von Archivieren und Wiederherstellen trennen.

**Type:** task

**Blocked by:** 62, 64

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Umfang einschließlich Revisionen, Meilensteinen, offenen Beiträgen und Verknüpfungen vor Bestätigung zeigen. Abbruch ändert nichts. Keine automatische Löschung aufgrund des Alters.
- [ ] Lokale Fassungen, Entwürfe, Rechte, Konflikte, Suchdaten und Vorschauen entfernen. Abhängige Ableitungen bereinigen oder sperren. Verspätetes Schreiben und Rücksicherung reaktivieren keine gelöschten Daten oder Rechte.
- [ ] Namen nur kurz in der lokalen Erfolgsmeldung zeigen. Andere Verweise zeigen danach „Quelle gelöscht“ ohne früheren Namen. Letzten Stand im Projekt ebenfalls prüfen.
- [ ] Chats, Tickets, externe Dateien und Git-Verlauf bleiben bestehen. Separate Dateientfernung bestätigen. Grenzen externer Sicherungen und lokalen Platzbedarf dokumentieren.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D05, D13, D25, D38, D39, D45](../specs/m15-entscheidungen.md) · Dachkriterien 39.35

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

Welle 0 · Die [Gegenprobe mit einer älteren Sicherung](../research/m15/47-speicher.md) brachte den gelöschten Eintrag und das frühere Recht zurück. Vor Aktivierung gegen die aktuelle Generation prüfen. Ohne Nachweis höchstens isoliert öffnen.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 9 (8797320ad bis 9fe08c777, Merge des Feature-Branchs fca6bf05a, Merge c9b2f9b18), Prüfung am Ende. Schemaschritt 13. Löschplan mit Abdeckungstest über alle Tabellen mit Arbeitsstand-Bezug, Grabstein und `secure_delete`. Exportierte Dateien bleiben bestehen und werden im Umfangsdialog genannt. Offen: zurückgespielte Datenbankkopie wird nicht erkannt (ADR 0028 dokumentiert). Knopf neben dem Lebenszyklus statt hinter dem Zustandswort (Clickdummy).
