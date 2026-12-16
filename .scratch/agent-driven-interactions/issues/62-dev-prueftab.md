# 62: Prüfaktionen und Widerruf ans Studio-Gateway binden

**What to build:** Ergänze die bestehende Studio-Prüfung um Textfelder, Auswahllisten, Scrollen und Viewportwechsel. Binde Ref, Sitzung und Dokumentstand an jeden Aufruf.

**Type:** task

**Blocked by:** 61

**Status:** needs-triage

Plan: [E13](../specs/entscheidungen.md) · [Dev-Browser](../specs/dev-browser.md) · [Auftrag 62](../specs/uebergabe.md#auftrag-62) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Die Referenzprüfung läuft mit `node .scratch/agent-driven-interactions/specs/mcp/dev-browser-check.mjs --view=stil`. Für die Produktumsetzung die vorhandenen Studio-Ports und lokale Testprojekte verwenden. Keine Abhängigkeit des Produktcodes von .scratch und keine Aktionen in Nutzersessions.

## Abnahmekriterien

- [ ] Nur beobachten erlaubt keine Eingaben. Lesen und testen gilt maximal 15 Minuten. Der Host verweigert alte Verweise nach Änderungen und alte Grants nach Widerruf.
- [ ] Tests belegen, dass Passwörter, fremde Seiten, Nutzeransicht und echte Entscheidungen nicht angesprochen werden. Die Testaufnahme enthält nur den Prüftab.
- [ ] Verbindungsende, Ablauf, Widerruf und Tabverlust sind getestet. Bereits gestartete Aktionen können keine neue Berechtigung erben.

## Comments
