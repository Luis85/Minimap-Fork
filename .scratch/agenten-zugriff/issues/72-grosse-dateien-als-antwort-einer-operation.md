# 72: Eine Operation liefert auch große Dateien

**What to build:** Ein Aufrufer bekommt über den Katalog auch eine Datei, die nicht in eine Antwort passt. Heute sagt `board.point-asset` bei Belegen ab etwa 3 MB `reply-too-large`.

**Type:** task

**Blocked by:** workflow-board/79

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 311

`board.point-asset` gibt die Bytes als base64 im Wert, denn ein Beleg ist eine beliebige Datei, nicht nur ein Bild (E311). Die Obergrenze einer Antwort ist `MCP_REPLY_MAX_BYTES`. Für Bilder gibt es schon einen Weg neben dem Wert: `image: true` in der Operation, die Bytes stehen in `images`, und die CLI schreibt sie mit `--out`.

**Vorschlag, nicht entschieden:** ein entsprechendes Merkmal für Dateien. Wie die Bytes über CLI und MCP kommen, klärt die Triage.

## Abnahmekriterien

- [ ] Der Weg ist mit dem Nutzer entschieden und steht im Rezept [Neue Operation der Agenten-API](../../../docs/howto/neue-operation-der-agenten-api.md).
  - Prüfung: review · Entscheidung im Plan, Abschnitt im Rezept · manual
- [ ] `board.point-asset` liefert über CLI und MCP jeden Beleg, den Minimap annimmt, mit seinem Medientyp und denselben Bytes wie die Datei.
  - Prüfung: critical · Test mit einem Beleg an der Obergrenze, je Gesicht · manual
- [ ] Rechte und die Sperre des Datenordners gelten auf dem neuen Weg wie im Wert.
  - Prüfung: critical · Test je Art von Aufrufer · manual

## Comments

- 2026-12-26: Angelegt nach E311 (workflow-board/79).
