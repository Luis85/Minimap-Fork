# 10: Kommando `npm run ueberblick`

**What to build:** Ein Kommando sagt, wo das Projekt steht, was neu ist, was auf den Nutzer wartet und wie weit die Roadmap ist, ohne die App und ohne ein Sprachmodell.

**Type:** task

**Status:** claimed

**Blocked by:** –

**Anforderungen:** A1, A2, A4

Plan: [Überblick behalten](../specs/ueberblick-behalten.md)

## Abnahmekriterien

- [ ] Ohne Angabe zeigt es je Vorhaben der Roadmap und je Epic den Stand: gemergt in den letzten 14 Tagen, offene Pull Requests mit Stufe, Tickets je Spalte.
- [ ] `neu --seit <Datum oder Ref>` nennt jeden Merge seitdem mit Titel und einem Absatz, geordnet nach Epic.
- [ ] `entscheidungen` nennt, was auf den Nutzer wartet: unentschiedene Vorhaben, Pull Requests im Review, blockierte Pull Requests und offene Rückfragen.
- [ ] Zwei Läufe auf demselben Stand geben dasselbe aus; ohne GitHub läuft es weiter und sagt, was fehlt.
- [ ] `--json` gibt dieselben Daten für Skills und Agenten aus.
