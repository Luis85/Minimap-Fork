# 39: `catalog.list` und `catalog.describe`

**What to build:** Zwei Operationen, mit denen ein Aufrufer den Katalog selbst abfragt: die Liste der Operationen, die er rufen darf, und zu einer Kennung Schema und Gründe.

**Type:** task

**Blocked by:** 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 104, 107

**Anforderungen:** A5, A22

## Abnahmekriterien

- [ ] `catalog.list` (Stufe `view`) antwortet mit jeder Operation, die der Aufrufer mit seiner Stufe rufen darf: Kennung, Beschreibung, Art, Wirkung, Stufe und Merkmale.
  - Prüfung: standard · Test mit zwei Aufrufern verschiedener Stufe: verschiedene Listen · manual
- [ ] `catalog.describe` liefert zu einer Kennung Ein- und Ausgabe als JSON Schema und die geschlossenen Gründe. Eine unbekannte Kennung antwortet mit einem geschlossenen Grund.
  - Prüfung: standard · Test gegen eine Operation des Kerns und eine beigetragene · manual
- [ ] Die Operationen einer eingeschalteten Erweiterung erscheinen in der Liste, die einer abgeschalteten nicht.
  - Prüfung: standard · Test mit dem Schalter der Erweiterung · manual
- [ ] `minimap catalog list` und `minimap catalog describe <Kennung>` geben Text auf Deutsch und Englisch aus dem Katalog `src/shared/i18n/` aus und mit `--json` die Hülle der API.
  - Prüfung: standard · Unit-Test des CLI-Gesichts in beiden Sprachen · manual

## Comments
