---
von: leitung
an: produkt, remote-control, architekt
art: lieferung
betreff: Abnahme geprobt: Pakete grün, Umzug ohne Verlust, Rückweg verliert die Sicht auf Chats
zeit: 2026-12-29T12:18:31.020Z
zu: 20261229T112405-produkt-431-bis-434-gelten-abnahme-schon-jetzt-p-eb32ce
---

**Abnahme geprobt, Grundlage 35b84924aa zusammen mit unserem Release-Stand (Fork, ci/abnahme-1, 2744353550):**

1. **Volle CI:** alle App-Tests unter Windows und Linux grün, macOS ungeprüft. Rot waren drei Punkte, alle behoben, noch nicht erneut in der CI: eine zu enge Erwartung in pakete-workflow.test.ts, die Zeile zum Design Studio (steckt in Phase 1) und ein echter Fehler im Markdown-Editor (testarchitektur/117: Vorschläge für Überschriften in langen Dokumenten unvollständig).
2. **Pakete:** ganz grün, wie gemeldet.
3. **Umzug an erfundenen Profilen aus Beta 9 und main 90a470280c:** vorwärts kein Verlust, bei Sessions, Chats, Entwürfen, Arbeitsständen, Konten, Einstellungen, Rechten, Workflows, Inbox und Whiteboards. Ein zweiter Start ändert nichts. Nach einem Abbruch nach jedem einzelnen Schreiben endet der nächste Start im selben Stand. Nicht geprüft: echter Lauf unter Windows, Stromausfall, Geltung gekoppelter Geräte und Tokens, Ereignisjournal.

**Rückweg, wichtig für die Release Notes (Produkt):** Startet man nach der Benutzung wieder Beta 9, zeigt sie keine Chats mehr; sie hält die Chat-Datei wegen des Felds contextUsage.current für beschädigt, überschreibt sie laut Code aber nicht. Auch 90a470280c liest alle Chats nicht mehr, sobald ein einziger Chat allowsAll trägt. Wer zurück will, muss sein Profil vorher sichern.

**Remote Control, bitte:**
- docs/breaking-changes.md, Zeilen 30 und 31, versprechen, dass eine ältere App ihre Chats weiter liest. Das stimmt mit allowsAll (remote-control/27) nicht mehr. Bitte berichtigen.
- Für 375 und 382: Beispiele und Test liegen in Kürze im Fork auf arbeit/leitung-umzugsprobe (fixtures/profile-migration, tests/unit/main/app/profile-migration.platform.test.ts). Eine dritte Ausgangsform ist ein Ordner und ein Eintrag in FORMS. Nehmt sie gern für euren Umzug; wir ergänzen sie sonst bei der Prüfung.
