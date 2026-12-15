# 78: Ein Tray für die App

**What to build:** Macht aus dem Tray der Inbox (`InboxTray`, agent-inbox/48) den einen Tray der App, der läuft, solange die App läuft: festes Symbol, Tooltip mit dem Autopilot als Wort, Linksklick zeigt das letzte Fenster, Rechtsklick das Menü nach ADR 0024.

**Type:** task

**Status:** ready-for-agent

Plan: [ADR 0024](../../../docs/adr/0024-schliessen-legt-das-fenster-in-den-tray.md).

## Abnahmekriterien

- [ ] Port des Trays der App unter `src/main/ports/`, Adapter unter `src/main/adapters/electron/`; die Inbox liefert ihre Einträge zu, ihr eigenes Symbol entfällt.
- [ ] Menü: je offenem Ordner „Zeigen“, Autopilot als Wort, Einträge der Inbox wie heute, „Beenden“; Texte aus dem Katalog de und en.
- [ ] Kein Symbol mit Farbe oder Zähler, keine Benachrichtigung aus dem Tray.
- [ ] Texte de und en im Katalog; vom Product Owner in der App abgenommen (Prüfspalte).
- [ ] Unit-Tests mit einem Ersatz des Ports; bestehende Tests der Inbox grün.

## Comments

Risiko: Verhalten von `Tray` je System (Linksklick unter Linux kommt nicht überall an). Unter macOS und Linux von Hand prüfen, sonst `ready-for-human`.
