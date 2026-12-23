---
stage: clarify
---

# 63: Entscheidung: eigene Server in der Quota-Abfrage von Claude

**What to build:** Klären, ob `--mcp-config` auf `claude.quota` als Lockerung gilt, und die Angabe im Katalog danach setzen.

**Type:** task

**Status:** needs-info

Aus der Prüfung von 55. Trägt der Nutzer dort eigene Server ein, bekommt die Abfrage sie; die Einstellungen zeigen dafür keine Folge, denn der Eintrag sagt `loosens: false`. Beim benachbarten `--strict-mcp-config` steht die Folge `own-servers`.

## Einstiegspunkte (Stand 8937986f4)

- `src/shared/cli-calls/claude-runs.ts`: Weg `claude.quota`, Einträge `strict-mcp-config` und `mcp-config`

## Abnahmekriterien

- [ ] Die Antwort des Nutzers steht unter `## Comments`: (a) `mcp-config` zeigt bei anderem Wert die Folge `own-servers`, oder (b) es bleibt ohne Folge, mit Begründung im Kommentar am Eintrag.
  - Prüfung: review · manual
- [ ] Katalog und Test entsprechen der Antwort.
  - Prüfung: standard · `catalog.test.ts` · manual

## Comments
