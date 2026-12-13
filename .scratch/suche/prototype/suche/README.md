# Suche ausprobieren

Den [Clickdummy](clickdummy.html) öffnen. Die Datei läuft direkt in einem Desktop-Browser. Sie nutzt Tokens, Knöpfe und Titelzeile der App (`styles/tokens.css`, `buttons.css`, `TitleBar.vue`, `SidePanel.vue`). Rahmen, Eingabezeile, Trefferzeile und Fuß stammen aus der heutigen Dateisuche (`FileSearch.vue`). Grundlage sind die Entscheidungen in [`../../specs/app-suche.md`](../../specs/app-suche.md) und Ticket [01](../../issues/01-klickdummy-suche.md).

Echt sind die Features, Epics, Tickets und Dateien dieses Repos (Stand 12. Dezember 2026, `324d9e2c` plus die Tickets der Suche). Für den Reiter „Text“ liegt der Text der offenen Tickets, der Specs und von 30 Quelldateien bei, jeweils nur die ersten Zeilen. Die Befehle sind die aus dem Register (`src/shared/app-menu-commands.ts`) mit ihren deutschen Titeln.

Erfunden sind die Sessions mit ihren Status, die Inbox-Chats, die Worktrees und die Terminals. Gespeichert wird nur die Liste „zuletzt verwendet“, und zwar im Browser.

## Zum Durchklicken

1. **Öffnen:** Die Lupe in der Titelzeile (vor dem Knopf der rechten Seitenleiste) oder Strg+K öffnet die Suche unter „Alle“, Strg+P unter „Dateien“, Strg+F unter „Sessions“. Im Reiter „Files“ öffnet der Knopf „Datei suchen“ die Suche unter „Dateien“. `/` im Reiter „Work“ öffnet sie unter „Sessions“; dafür zuerst in die Seitenleiste klicken.
2. **Leer:** Ohne Eingabe stehen oben die Schnellaktionen, darunter je Kategorie fünf zuletzt verwendete Elemente.
3. **Tippen:** Mit „suche“ oder „terminal“ erscheinen Gruppen in fester Reihenfolge, je höchstens fünf Treffer. „Alle Tickets“ wechselt in den Reiter „Tickets“. Archivierte und alte beendete Sessions stehen hinten und sind gekennzeichnet, zum Beispiel bei „spike“ oder „grilling“.
4. **Präfixe:** `#42` findet Ticket 42 in jedem Feature. `>teil` sucht nur unter den Aktionen.
5. **Text:** Im Reiter „Text“ mit „ripgrep“ oder „Suchfeld“ laufen die Fundstellen gebündelt ein, gruppiert nach Datei, Ticket oder Chat. Enter öffnet die Vorschau an der Zeile, bei Tickets die Ticket-Details und bei Chats den Chat an der Nachricht.
6. **Öffnen:** Enter öffnet den Treffer. Strg+Enter öffnet Sessions, Dateien und Terminals daneben.
7. **Filter auf Seiten:** Mit „Feature Backlog“ (Aktion) oder einem Feature-Treffer öffnet sich eine Seite mit eigenem Filter. Strg+F fokussiert dort den Filter der Seite, nicht die Suche.
8. **Reiter wechseln:** Strg+Tab und Strg+Umschalt+Tab. Der Browser fängt Strg+Tab ab, im Dummy geht daher auch Alt+→ und Alt+←.

## Leiste „Prototyp“

Die Leiste rechts unten:
- **Startseite:** kein Ordner offen, nur Aktionen und zuletzt geöffnete Ordner.
- **Viele Sessions und Chats:** 380 Sessions mit langen Titeln, 60 Chats.
- **Nichts zuletzt verwendet**
- **Langsame Textsuche:** Der Ladezustand bleibt sichtbar.
- **ripgrep fehlt:** Fehler im Reiter „Text“.
- **Zurücksetzen**

Das Protokoll in der Leiste nennt, was die App öffnen oder ausführen würde.

## Direkt in einen Zustand springen

- `clickdummy.html#open`
- `#q=suche`
- `#tab=text&q=ripgrep`
- `#tab=tickets&q=%2342`
- `#q=%3Eteil`
- `#start&open`
- `#viele&q=status`
- `#tab=text&q=suche&rgfehlt`
- `#side=explorer`
- `&panel` öffnet zusätzlich die Leiste.
