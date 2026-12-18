---
stage: build
---

# 06: Designsysteme anlegen, importieren, duplizieren und einrichten

**What to build:** Plus mit „Aus Beschreibung“, „Aus dem Projekt ableiten“ (Dialog „Neue Session“ mit Ort und Startauftrag), „DESIGN.md importieren“, „Duplizieren“ und „DESIGN.md einrichten“ mit „Am Ort verknüpfen“ (D8, D13, D21, D29, D35).

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] „Aus Beschreibung“ und „Aus dem Projekt ableiten“ öffnen „Neue Session“ mit Name, Ort und Startauftrag aus dem Katalog; der Auftrag folgt Name und Beschreibung, bis er von Hand geändert ist („angepasst“) (D8, D21).
  - Prüfung: test · Startauftrag nennt Pfad und Regeln · studio
- [ ] Importieren aus derselben Liste wie „Nicht eingerichtet“ plus „Andere Datei …“ (nativer Dialog); Name aus dem Frontmatter vorbelegt (D8).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] Duplizieren kopiert `DESIGN.md` und Musterseite, Name „<Name> (Kopie)“; keine Session (D29).
  - Prüfung: test · erfüllt wie beschrieben · manual
- [ ] „DESIGN.md einrichten“ mit „Am Ort verknüpfen“ (vorgewählt) oder „Als Kopie importieren“ (D13).
  - Prüfung: test · verknüpft schreibt nur den Verweis · manual
- [ ] Kein Weg startet ungefragt eine Session; keine Änderung an der Claude-Code-Konfiguration (D21, D29).
  - Prüfung: review · erfüllt wie beschrieben · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 4 (6350b6900, 32ce60d7e, 1e736e776), Prüfung am Ende. Offen: „Session starten …“ bei fehlender Musterseite (07) nutzt noch den allgemeinen Prototyp-Auftrag statt des Designsystem-Startauftrags.
