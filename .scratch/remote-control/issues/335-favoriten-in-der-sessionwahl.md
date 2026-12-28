# 335: Favoriten stehen in der Sessionwahl des Eingabefelds oben

**What to build:** Die Auswahl, in welche Session das Eingabefeld schreibt, beginnt mit einer angehefteten Gruppe „Favoriten“. Ein Chat lässt sich auch aus dem offenen Chat heraus zum Favoriten machen.

**Type:** task

**Status:** needs-triage

Meldung: FB-123 · Verwandt: 96 (Favoriten in der Übersicht), 269 (Eingabefeld mit laufender Session), 285 (Menü der Zeile), 260 (Menü des Chats), 294, 332

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „ich möchte sessions favorisieren können. Eine favorisierte session ist im session picker des composers eine oben angepinnte gruppe“

**Nutzen:** Die paar Chats, in die man ständig schreibt, sind mit zwei Tipps erreichbar, auch wenn viele andere laufen.

## Befund

**Belegt** (nur gelesen):

- Favoriten gibt es schon (96): Im Menü „⋯“ einer Zeile der Chatübersicht steht „Favorit“, und die Übersicht zeigt sie oben als eigene Gruppe. Sie liegen am Rechner und gelten auf jedem Gerät.
- Die Sessionwahl (`TargetSheet.vue`) kennt sie nicht. Sie ist eine flache Liste, zuletzt benutzte zuerst (`choices` in `use-target.ts`).
- Die Angabe ist schon am Handy (`favorite` an der Zeile). Am Rechner fehlt für die Gruppe nichts.
- Im Menü des offenen Chats (`ChatMenu.vue`) fehlt „Favorit“.
- In der Übersicht gilt der Favorit für das ganze Gespräch, markiert wird dessen oberste Session. Einen einzelnen Zweig kann man nicht markieren.

## Abnahmekriterien

- [ ] Gibt es Favoriten, die gerade eine Nachricht annehmen, beginnt die Sessionwahl mit der Gruppe „Favoriten“, darunter stehen die übrigen. Jede Session steht genau einmal da.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ohne Favoriten sieht die Auswahl aus wie heute, ohne leere Gruppe und ohne Überschrift.
  - Prüfung: standard · Komponententest
- [ ] In beiden Teilen stehen zuletzt benutzte zuerst. Solange die Auswahl offen ist, springt keine Zeile unter dem Finger weg.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Suche findet Favoriten und übrige; Treffer unter den Favoriten bleiben oben.
  - Prüfung: standard · Komponententest
- [ ] Im Menü des offenen Chats lässt sich „Favorit“ setzen und wegnehmen. Es ist dieselbe Markierung wie in der Übersicht, mit demselben Zeichen und Wort.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] In einem Zweig sagt das Menü, dass der Favorit für das ganze Gespräch gilt.
  - Prüfung: standard · Komponententest
- [ ] Nimmt der Rechner die Änderung nicht an, steht der alte Stand wieder da, mit einer Meldung. Ohne das Recht dazu fehlt der Eintrag.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören die Gruppe als Überschrift.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: Gemeint ist die Auswahl, in welche laufende Session das Eingabefeld schreibt (269). Die vorhandenen Favoriten gelten auch dort, es entsteht keine zweite Art. Beendete und nur lesbare Sessions fehlen in der Auswahl wie heute, auch als Favorit. Der Eintrag im Menü des offenen Chats ist von mir ergänzt.
- 28.12.2026, Projektleitung: Angenommen. Wartet auf den Umbau der Architektur und kommt danach früh, weil es klein ist und nur die Handyseite betrifft.
