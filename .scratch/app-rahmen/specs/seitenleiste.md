# Ribbon und Seitenleiste (Entwurf)

Eine schmale Symbolleiste ganz links, das **Ribbon**, wird die Hauptnavigation der App. Sie schaltet die Bereiche um, wie heute die Reiter der Seitenleiste. Die Seitenleiste daneben zeigt den Inhalt des gewählten Bereichs. Das Ribbon zeigt normalerweise nur Symbole und lässt sich auf Symbol und Beschriftung ausklappen. Vorbild ist das Ribbon von Obsidian, hier aber als Hauptnavigation.

- Recherche: [`research/seitenleiste-links/dossier.md`](../research/seitenleiste-links/dossier.md) (ITER-01, 2026-12-14, Empfehlung research-more, Konfidenz medium).
- Clickdummy: [`prototype/seitenleiste/`](../prototype/seitenleiste/README.md), Variante D.
- Tickets: noch keine; sie entstehen, wenn der Clickdummy abgenommen ist.

## Entscheidungen

1. **Ribbon als Hauptnavigation** (2026-12-14, Produktverantwortlicher): Die Ribbonbar links der App ist die Hauptnavigation; über sie werden die Bereiche umgeschaltet. Normal Symbolleiste, ausklappbar auf Symbol plus Beschriftung. Gewählt aus den Varianten heute, A „Zwei Zonen“, B „Orte oben, Inhalt folgt dem Ort“ und D „Ribbon“ des Clickdummys; die anderen bleiben nur für den Vergleich im Testmodus (EXP-03).
2. **Bereiche im Ribbon** (Stand Clickdummy): Workspace, Sessions, Feature Backlog, Inbox, Workflows, Dateien, Worktrees, Studio; unten Einstellungen und Ein-/Ausklappen.
3. **Zählen** (Vorschlag im Clickdummy, zur Abnahme): „braucht dich“ in Amber zählt nur, was du beantwortest: Sessions und Inbox. Die Summe in der Titelzeile ist die Summe dieser Zähler. Workflows zeigen „n läuft“. Im Symbolmodus steht neben dem Symbol nur die Zahl; das Wort steht in der Titelzeile.
4. **Klick auf den aktiven Bereich** (Vorschlag im Clickdummy, zur Abnahme): klappt die Seitenleiste ein oder aus, wie die Activity Bar von VS Code.
5. **Ribbon-Maße** (2026-12-14, Produktverantwortlicher): Das Ribbon ist 44 px breit, das Symbol steht mittig, der Zähler liegt auf der oberen rechten Ecke des Symbols und verbreitert die Leiste nicht.
6. **Bündige Überschriften** (2026-12-14, Produktverantwortlicher): Überschrift und Inhalt jedes Bereichs der Seitenleiste beginnen auf derselben Linie, 16 px vom Rand.
7. **Filter als Menü** (2026-12-14, Produktverantwortlicher): Im Bereich Sessions wird „Filtern“ ein Symbolknopf in der Kopfzeile, der ein Menü öffnet; ein gesetzter Filter steht als Wort unter der Kopfzeile.
8. **Gruppiert oder ohne Gruppierung** (2026-12-14, Produktverantwortlicher): Die Sessions lassen sich gruppiert (Feature › Ticket › Session) oder als flache Liste zeigen, gemerkt. Vorschlag im Clickdummy, zur Abnahme: als Gruppe „Anzeige“ im Filtermenü, wie heute „Gruppieren“ in `SessionFilters.vue`; die flache Liste sortiert braucht dich, läuft, frei, dann nach Zeit, beendete gefaltet am Ende.
9. **Filter nach Anbieter, Art und Konto** (2026-12-14, Produktverantwortlicher): Das Filtermenü enthält auch die Filter der App aus `SessionFilters.vue`: Anbieter (Claude Code, Codex), Art (Terminal, Chat) und Konto (nur bei Chat-Sessions), je Einzelwahl mit „Alle“. Vorschlag im Clickdummy, zur Abnahme: Reihenfolge Status, Anbieter, Art, Konto, Anzeige; Anzahl je Eintrag; ein langes Menü rollt.
10. **Filter wirken überall gleich** (2026-12-14, Produktverantwortlicher): Die Seite „Sessions“ filtert mit der Seitenleiste mit, auch die Zähler und „Beendet (n)“; dort steht „Filter aktiv: …“ mit Löschknopf. Gruppen mit weniger als zwei Werten fehlen im Menü. Die Anzahl je Eintrag beachtet die Filter der anderen Gruppen. Passt nichts, steht „Keine Session passt zu den Filtern.“ (neuer Katalogtext) mit „Filter löschen“; „Keine Sessions mit diesem Status.“ bleibt für einen reinen Statusfilter. Titelzeile und Ribbon zählen weiter ungefiltert.
11. **Geschlossener Rahmen** (2026-12-14, Produktverantwortlicher): Unter der Titelzeile läuft eine Linie über die ganze Breite; die rechten Linien von Ribbon und Seitenleiste beginnen an ihr, in jedem Zustand.
12. **Überschrift führt zur Übersicht** (2026-12-14, Produktverantwortlicher): Die Überschrift eines Bereichs mit eigener Übersichtsseite (Sessions, Feature Backlog, Inbox, Workflows, Studio) ist klickbar und öffnet die Übersicht, markiert mit `aria-current` solange sie offen ist. Ist eine Session (oder ein Feature, Lauf, Prototyp) geöffnet, steht vor dem Namen ein Pfeil zurück („← Sessions“), wie `.back-link` der App. Vorschlag im Clickdummy, zur Abnahme.

## Offen

- Gilt die Zahl neben dem Symbol mit dem Wort in der Titelzeile als „Status immer auch als Wort“ (DESIGN.md, Regel „The Word Beside the Colour“)? Die Recherche hatte eine reine Symbolspalte deshalb ausgeschlossen (F-069, F-095).
- Nutzerbelege fehlen (F-121); Experimente EXP-01 bis EXP-08 der Recherche.
- Abbildung der gemerkten Reiter (`sidebarTabs`) auf Bereiche und Kürzel je Bereich (A-20, A-22, EXP-05, EXP-08).
