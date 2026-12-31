# Gemeinsames Terminal

Vom Handy startet der Nutzer eine Shell auf dem Rechner. Dort geht das Standardterminal des Systems auf, verbunden mit derselben Shell. Beide Seiten sehen dasselbe und tippen. Grundlage: Gespräch mit dem Nutzer am 30.12.2026.

## Anforderungen

- **A1** · muss · Vom Handy lässt sich eine Shell auf dem Rechner starten und bedienen. · Quelle: Nutzer am 30.12.2026
- **A2** · muss · Am Rechner ist sie ein vollständiges eigenes Terminal, und zwar das Standardterminal der Maschine. · Quelle: Nutzer am 30.12.2026
- **A3** · muss · Beide Seiten schreiben in dieselbe Shell. · Quelle: Nutzer am 30.12.2026
- **A4** · muss · Nur der Mensch erreicht die Shell, vom Handy nur mit „Zusatzrechte“. · Quelle: Entscheidung 6

## Entscheidungen

Vom Nutzer am 30.12.2026 angenommen („accepted“).

1. **Minimap startet und hält die Shell.** Ein schon offenes fremdes Terminal übernimmt Minimap nicht. Der Rechner verbindet sich mit `minimap attach <id>`.
2. **Direkte Eingabe.** Beide Seiten tippen ohne Abgleich mit der Fassung des Bildschirms, den `remote.input` heute verlangt. Bei laufender Ausgabe wiese er fast jede Taste ab. Für Terminals von Agenten bleibt er.
3. **Größe.** Ist ein Terminal am Rechner verbunden, bestimmt es die Größe, und das Handy zoomt oder schiebt. Sonst gilt die Breite des Handys.
4. **Trennen ist nicht Beenden.** Handy weglegen oder das Fenster am Rechner schließen trennt nur. Die Shell endet mit `exit`, mit „Beenden“ am Handy oder mit Minimap.
5. **Die Shell endet mit Minimap**, nach einer Warnung. Kein eigener Hintergrunddienst (E2 der [Zielarchitektur](../../architecture/specs/zielarchitektur.md)).
6. **Nur mit „Zusatzrechte“.** Agenten bekommen keinen Weg hinein (E92).
7. **Ordner.** Die Shell startet im Ordner des Projekts, auf Wunsch in einem seiner Worktrees.
8. **Ohne angemeldeten Bildschirm** startet die Shell trotzdem, solange Minimap läuft. Das Fenster lässt sich später öffnen.
9. **Standardterminal.** Windows 11 und macOS: die Einstellung des Systems. Linux: `xdg-terminal-exec`, dann `x-terminal-emulator`. Eine Einstellung in Minimap geht vor.
10. **Schon berechtigte Geräte** bekommen Shells erst, wenn der Nutzer das je Gerät einmal am Rechner bestätigt.
11. **Erst ein Clickdummy** für die Handyseite, dann 479. 478 kann unabhängig davon beginnen.
12. **Ohne Verbindung Getipptes** geht nie von selbst hinaus. Ist die Verbindung wieder da, wählt der Nutzer „Senden“ oder „Verwerfen“.
13. **Eine Reihe mit sieben Tasten:** Esc, Tab, Strg und die Pfeile. Zeichen wie `|`, `~` und `/` kommen von der Tastatur des Handys.
14. **Der [Clickdummy](../prototype/gemeinsames-terminal/README.md) ist abgenommen** und die Vorlage für 479.
15. **478 vor `sessions/77`.** Der Umbau des Besitzes entsteht so, dass 77 ihn übernehmen kann.
16. **Der Bau ist zurückgestellt.** Plan, Tickets und Clickdummy kommen nach `main`, gebaut wird später.
17. **Ein Terminal ist ein Client des Servers.** `minimap terminal` startet eine Shell am Rechner, das Fenster von Minimap zeigt sie auch ([Server als Engine](server-als-engine.md)).

## Was sich an früheren Entscheidungen ändert

- **[ADR 0053](../../../docs/adr/0053-fernzugriff-vom-handy-im-lokalen-netz.md), „Weniger als am Rechner“:** Bisher braucht jeder Befehl eines vom Handy gestarteten Chats eine Freigabe. Eine Shell führt alles sofort aus, mit den Rechten des Nutzerkontos und auch außerhalb des Projekts. Das braucht einen Nachtrag.
- **E117 und `src/main/terminal/CLAUDE.md`, „Kein PTY ohne Besitzer“:** Vom Handy gestartete Shells gehören dem Kern. Shells aus dem Fenster enden weiter mit ihm.
- **[Nahtlos](nahtlos.md), Entscheidung 2:** Ein laufendes Terminalprogramm hält Updates auf. Ohne Fenster fällt eine vergessene Shell weniger auf; das Handy zeigt darum, welche noch läuft.

## Reihenfolge

| Ticket | Ergebnis |
| --- | --- |
| [478](../issues/478-shell-im-kern-fuer-geraete.md) | Der Kern hält die Shell, ein Gerät startet und bedient sie |
| [479](../issues/479-terminal-am-handy.md) | Terminal im Vollbild am Handy |
| [480](../issues/480-minimap-attach.md) | `minimap attach` in jedem Terminal des Rechners |
| [481](../issues/481-standardterminal-oeffnen.md) | Das Standardterminal geht von selbst auf |

## Nicht enthalten

Fremde offene Terminals übernehmen, Zugriff über das Internet, Shells, die Minimap überleben, Zugriff für Agenten.
