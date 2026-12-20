# 06: Bildinhalte und Annotationen am MCP-Port

**What to build:** `McpToolReply` bekommt Bilder, `McpToolDescriptor` bekommt `annotations`, und der HTTP-Host und der stdio-Server geben beides nach MCP aus.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `McpToolReply` hat `images: { mimeType, data }[]` (leer als Vorgabe); der Host schickt sie als `type: "image"` nach dem Textblock.
  - Prüfung: standard · Konformitätstest mit SDK-Client liest Text und Bild · manual
- [ ] `McpToolDescriptor` hat `annotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`); `tools/list` gibt sie aus; bestehende Server bleiben ohne.
  - Prüfung: standard · Test von `tools/list` für extensions, inbox, app · manual
- [ ] Eine Obergrenze je Antwort (Byte) mit Grund `reply-too-large`, statt eine zu große Antwort zu schicken.
  - Prüfung: standard · Test mit übergroßem Bild · manual

## Comments
