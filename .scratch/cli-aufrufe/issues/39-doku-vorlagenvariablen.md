# 39: Doku: Vorlagenvariablen in Architektur, Rezept und Setup-Vorlage

**What to build:** `docs/architecture.md` nennt `src/shared/template-variables/`; ein Rezept sagt, wie eine Variable dazukommt; die Doku der Sitzungsvorlagen in `shared/setup/content/{de,en}/issue-tracker.md` verweist auf den Katalog.

**Type:** task

**Blocked by:** 35, 36

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Rezept `docs/howto/vorlagenvariable.md`: Eintrag, Resolver, Text im Katalog, Beispielwert, `uses`; der Test aus 34 als Nachweis.
  - Prüfung: review · Rezept an einer neuen Variable durchgegangen · manual
- [ ] Die Kommentare mit Listen der Variablen (`builtin-templates.ts:14-36`, `setup/templates.ts:7-8`) verweisen auf das Verzeichnis statt eigene Listen zu führen.
  - Prüfung: standard · Inhalt verglichen · manual
- [ ] `research/variablen-inventar.md` als Stand vor der Migration markiert; `GLOSSARY.md` hat „Vorlagenvariable“.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments
