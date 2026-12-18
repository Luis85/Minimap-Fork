# 08: Einrichtung in `.mcp.json`: Diff, Einrichten, Entfernen, drei Zustände

**What to build:** Abschnitt *Im Projekt* der Gruppe „MCP-Server“: für die Umgebung des Fensters den Zustand von `.mcp.json` zeigen und die eigenen Einträge `minimap-extensions` und `minimap-inbox` nach Diff und Bestätigung einrichten oder entfernen.

**Type:** task

**Blocked by:** 03, 07

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q9, Q10, Q11, Q12, Q13, Q17, Q18, Q19. [ADR 0028](../../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md).

## Abnahmekriterien

- [ ] Der Eintrag je Server ist genau `{"type":"http","url":"http://127.0.0.1:${MINIMAP_MCP_PORT:-47615}/mcp/<server>","headers":{"Authorization":"Bearer ${MINIMAP_MCP_TOKEN}","X-Minimap-Folder":"${PWD}"}}`; kein Token, kein Pfad, kein stdio-Eintrag (Q12).
  - Prüfung: critical · Unit-Test des erzeugten Eintrags; Review: kein Geheimnis im Ergebnis · manual
- [ ] Zustand je Server als Wort: *nicht eingerichtet* (kein Eintrag mit dem Namen), *eingerichtet* (gleich dem erzeugten), *abweichend* (Name da, Inhalt anders). Ohne offenen Ordner zeigt der Abschnitt nur die Zeile „Kein Ordner offen“ (Q23).
  - Prüfung: standard · Unit-Tests der drei Zustände, auch bei fehlender Datei · manual
- [ ] „Einrichten …“ und „Entfernen …“ zeigen vorher einen Diff; geschrieben wird erst nach Bestätigung. Ohne Klick schreibt Minimap nie in `.mcp.json`.
  - Prüfung: critical · Komponententest: Abbrechen schreibt nichts; E2E: Einrichten nach Bestätigung · manual
- [ ] Geschrieben werden nur die eigenen Einträge; der Rest der Datei bleibt Byte für Byte (Einrückung, Reihenfolge, Zeilenenden, fremde Server). Fehlt die Datei, legt Einrichten sie an.
  - Prüfung: critical · Unit-Tests mit Dateien mit Tabs, CRLF, fremden Servern und Schlüsseln außer `mcpServers`: alles außer dem eigenen Eintrag ist danach gleich · manual
- [ ] *Abweichend*: Einrichten zeigt den Diff vom vorhandenen zum erzeugten Eintrag und fragt; nie still überschreiben (Grund `entry-modified`, bis der Nutzer bestätigt).
  - Prüfung: critical · Unit-Test: ohne Bestätigung bleibt der geänderte Eintrag · manual
- [ ] Hat sich die Datei zwischen Diff und Bestätigung geändert, schreibt Minimap nicht (`file-changed`) und zeigt den neuen Diff. Ist sie kein gültiges JSON, schreibt Minimap nicht (`file-invalid`).
  - Prüfung: critical · Unit-Tests mit Änderung nach dem Diff und mit kaputtem JSON · manual
- [ ] Entfernen löscht nur `minimap-extensions` und `minimap-inbox`; ein leeres `mcpServers` bleibt als leeres Objekt; die Datei wird nie gelöscht.
  - Prüfung: critical · Unit-Test · manual
- [ ] Geschrieben wird über den Port der Umgebungsdateien mit Erwartung (kein Überschreiben fremder Änderungen); Gründe als geschlossene Menge (`folder-not-open`, `entry-modified`, `file-invalid`, `file-changed`), keine Ausnahmen.
  - Prüfung: standard · Unit-Test gegen den Fake des Ports · manual
- [ ] E2E-Journey: Ordner öffnen, in *Im Projekt* „Einrichten …“, Diff bestätigen, *eingerichtet* sehen, `.mcp.json` enthält den Eintrag; „Entfernen …“, *nicht eingerichtet*.
  - Prüfung: review · Journey nach `docs/howto/e2e-journey.md` · manual

## Comments

- 2026-12-18: Clickdummy abgenommen (02). Das Kriterium „Hinweis unter dem Abschnitt“ ist gestrichen (Q22); ohne Ordner die Zeile „Kein Ordner offen“ (Q23); „Ersetzen“ und „Entfernen …“ als gefährliche Aktion (Q29). Entwurf `prototype/einstellungen/McpProject.vue` (auf `DiffBody` und `ModalDialog`). `DiffTable.vue` bricht lange Zeilen nicht um: eine Variante statt `:deep(.text)`; prüfen, ob die neue Zeile über der alten stehen soll.
