# 59: Die Erlaubnisliste der `core`-Sonderrechte ist leer

**What to build:** Kein Kern-Plugin hält mehr ein `core`-Sonderrecht; ein neues Kern-Plugin braucht einen Ordner statt drei Teilen und vier Listeneinträgen.

**Type:** task

**Blocked by:** 57, 58, 38

**Status:** needs-info — wartet auf den Entwurf der Host-Dienste

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86

**Anforderungen:** A10

## Abnahmekriterien

- [ ] `tests/lint/core-glieder-erlaubt.ts` hat 0 Einträge, oder jeder verbliebene nennt die Entscheidung des Nutzers im Plan.
  - Prüfung: standard · Lauf des Regeltests; Zielwert im Plan nachgeführt · manual
- [ ] `CoreContext.core` ist entfernt oder leer.
  - Prüfung: standard · Typecheck · manual
- [ ] Ein Beispiel-Plugin in einem einzigen Ordner wird ohne weiteren Listeneintrag geladen.
  - Prüfung: review · Test mit einem Plugin unter `fixtures/` · manual
- [ ] `docs/architecture.md` und das Rezept für eine neue Kern-Erweiterung in `docs/howto/` sind nachgezogen.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments
