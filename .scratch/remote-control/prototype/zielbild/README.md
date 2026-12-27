# Remote Control am Handy ausprobieren

**Entwurf vom 27.12.2026 für [#386](https://github.com/MichaelKayos/Minimap/pull/386).** Die [30 Ansichten](../../specs/zielbild/sitemap.md) bilden [zwölf Abläufe](../../specs/zielbild/user-flows.md). Alle Projekte, Nachrichten und Ergebnisse sind Beispiele. Die gebaute Einzeldatei funktioniert offline. Sie schreibt weder an einen Rechner noch an GitHub.

## Bauen und starten

Im eingerichteten Klon mit Node 24 aus dem Projektstamm starten. Die zusätzlichen Pakete liegen nur im ignorierten Ordner `artifacts/tmp/`.

```sh
npm install --prefix artifacts/tmp/zielbild-ui --no-audit --no-fund --ignore-scripts @nuxt/ui@4.13.3 tailwindcss@4.3.5 @iconify-json/lucide
node .scratch/remote-control/prototype/zielbild/build.mjs
```

Die Datei `dist/clickdummy.html` in diesem Ordner öffnen. Für Änderungen mit automatischem Neuladen den folgenden Befehl verwenden und die ausgegebene lokale Adresse öffnen.

```sh
node .scratch/remote-control/prototype/zielbild/build.mjs --watch
```

Die [Werkbank](../../../../docs/howto/clickdummy.md) liefert die Vite-Konfiguration. Der Clickdummy verwendet das eigene Theme für Nuxt UI und bindet die Schrift und seine Lucide-Zeichen ein. Desktop-Kit und Desktop-Stylesheet bleiben draußen.

## Vom Rahmen bis zur Komponente

1. **Haus.** Das erste Ziel sind die Projekte. „Weiter, wo du warst“ bringt dich direkt zum letzten Chat, Pull Request oder zur Unterhaltung. Wähle „Shop“ für die meisten Beispiele.
2. **Navigation.** Haus, Chats, Backlog, Inbox, Einstellungen. Leiste n2 zeigt Zeichen und die aktive Kapsel. Die Namen bleiben für Screenreader erhalten. „Backlog“ öffnet „Arbeitsstände“.
3. **Chatliste.** „Braucht dich“ filtert nach offenen Fragen. Die Liste zeigt die Frage im Wortlaut. Ordnen geht durch langes Drücken oder mit den Pfeilen unter „Ordnen“. Im Menü der Zeile lässt sich eine Gruppe wählen oder anlegen.
4. **Chat.** In „Suchindex bauen“ ersetzt Freigabe C das Feld. Alle Antworten sind einzelne Zeilen. In „Suche verbessern“ zeigt Feld a die feine Linie. Das Plus öffnet „Einfügen“ und „Foto oder Datei“. Nur „PR erstellen“ darf als Zusatzaktion neben „Senden“ stehen. „Mehr“ führt zur Aktivität und zum Feedback. Auch die Einstellungen öffnen Feedback.
5. **Bausteine.** Unter „Prototyp“ führen „Styleguide“ und „Design-System“ zu Farbkontrasten, Größen und bedienbaren Beispielen. Bei der Freigabe lassen sich Befehl, Datei, Werkzeug, Zweig, Abo und langer Inhalt vergleichen.

Die gestrichelte Leiste gehört zum Test. **Prototyp** bietet Abläufe, Ansichten und Lagen. **Schritte** zeigt während eines Ablaufs die Anleitung und die aktuelle Kennung. Der Pfeil beginnt von vorn. Ein neuer Ablauf setzt die Beispieldaten zurück.

## Zwölf Wege

Die Kennung als Fragment an die Adresse hängen oder unter „Prototyp“ wählen. Zum Beispiel beginnt `#UC3` direkt bei der Freigabe.

| Start | Ausprobieren | Ziel |
| --- | --- | --- |
| `#UC1` | Falschen Code, dann **426813** eingeben, Kennung vergleichen und bestätigen | Die Chats von Website erscheinen |
| `#UC2` | Letzte Stelle fortsetzen, über das Haus Archiv und Website öffnen, in Inbox und Backlog wechseln | „Weiter, wo du warst“ öffnet das richtige Detail mit Rückweg in seine Liste |
| `#UC3` | Befehl lesen, einmal erlauben, „Nächste“ antippen und die Frage beantworten | Die offenen Fragen sind erledigt |
| `#UC4` | Auftrag eingeben, neuen Worktree wählen, senden, Frage beantworten und an einer Antwort abzweigen | Ein neuer Zweig mit Rückweg zum Ursprung |
| `#UC5` | Zwei markierte Chats zusammenführen, antworten, Entwurf prüfen, Draft-PR anlegen, Autopilot beauftragen und antworten | Die Arbeit steht im Backlog zur Prüfung |
| `#UC6` | Von #42 abzweigen, Titel und Basis prüfen, anlegen, zur Session und über „Mehr“ zum Pfad | Die Karte zeigt die neue Arbeit unter #42 |
| `#UC7` | Epic und Feature anlegen, zwei Tickets wählen, PR planen, sichern, wieder öffnen, übernehmen und ein Ticket erledigen | Lokaler Arbeitsstand mit Fortschritt und Aktivität |
| `#UC8` | „Ticket erstellt“ wählen, Triage und Prompt eintragen, Agent freigeben, Watcher aktivieren und Treffer öffnen | Die gestartete Session verweist zurück zum Watcher |
| `#UC9` | Rabatt wählen, Notiz ergänzen, über „Lokal“ das Teilen einschalten, erneut „Lokal“ antippen und die Vorschau bestätigen | Nur die geprüfte Nachricht ist veröffentlicht |
| `#UC10` | Unter „Mehr“ Feedback geben, prüfen, korrigieren, veröffentlichen und zur Arbeit zurückgehen | Der Entwurf im Projektchat ist noch da |
| `#UC11` | Getrennt senden, unter „Lagen“ die Verbindung wiederherstellen, Text schreiben, „Neu laden“, Zugriff entziehen und neu koppeln | Keine Doppelung, nach Entzug keine alte Stelle |
| `#UC12` | Die drei Aktivitäten von „Produktsuche“ antippen und jeweils zurückgehen | #41, #42 und #43 öffnen ihre eigenen Übersichten |

Weitere Einstiege sind `#H1`, `#C3=suche`, `#C3=terminal`, `#C3=fremd`, `#B2=p42`, `#styleguide` und `#design-system`. Unter **Lagen** lassen sich etwa fehlende Projekte, Fehler beim Öffnen, Rechte, Git, GitHub-Konto, fehlende Bereiche, Rechner ohne Fenster, eine geänderte PR-Basis und eine ausbleibende Antwort einstellen. Unter `#C7=p42` lässt sich mit den letzten beiden Schaltern prüfen, wie der Entwurf bei einem neuen Commit und bei einer ausgebliebenen Antwort erhalten bleibt.

## Prüfen

Nach dem Bau mit dem Playwright des Projekts und installiertem Chromium ausführen. Für einen vorhandenen Systembrowser kann `CHROMIUM` den Pfad zur ausführbaren Datei enthalten.

```sh
node .scratch/remote-control/prototype/zielbild/check.mjs
```

Der Test bedient die Einzeldatei ohne Server. Er spielt alle zwölf Wege bei **320 × 568** und **390 × 844** CSS-Pixeln durch, öffnet jede Ansicht, prüft Überläufe und misst die Ziele gegen **44 × 44 px**. Bei der Karte ist der verschiebbare Ausschnitt beabsichtigt. Zusätzlich prüft er unter anderem den leeren Projektbereich, einen fehlgeschlagenen Start, Gruppen und Filter, die Rückkehr aus „Mehr“, die Übernahme aus einer fremden Session und fehlende Rechte. Er meldet JavaScript-Fehler und unerwartete Netzanforderungen.

## Anders als später

- **Eingabefeld.** `PhoneComposer` und `ScreenDock` kommen direkt aus dem älteren Stand von [#386 bei `223eac8ce7`](https://github.com/MichaelKayos/Minimap/tree/223eac8ce77f154088ffb0023537ff58611b4d38). Eigene Stile zeichnen die feine Linie. Das Menü nutzt den vorhandenen Platz für Aktionen. Die Komponenten unter `src/` bleiben unverändert. Damit fehlen die neue Tastaturbewegung und das Suchblatt für Referenzen. Der Entwurf zeigt C4 mit beschrifteten Feldern und C5 als eigenen Schritt. #372 platziert die Vorgaben am Composer und wechselt direkt zwischen Gespräch und Entwurf. Aus [#372 bei `3b0d25355a614379f15ce10578043bad907ff37c`](https://github.com/MichaelKayos/Minimap/tree/3b0d25355a614379f15ce10578043bad907ff37c) wurde kein Code übernommen.
- **Gerät.** Tastaturhöhe, Einklappen und Bewegung mit der iPhone-Tastatur, Sicherheitsabstände, VoiceOver und die Systemauswahl von Kamera, Fotos und Dateien müssen noch auf einem echten Gerät geprüft werden. Der Entwurf erlaubt die Wischgeste zum Ausprobieren auch ohne Installation. Später gilt sie nur in der installierten iPhone-App.
- **Anhänge.** Einfügen benötigt die Zwischenablage des Browsers. Ohne diese Funktion entfällt der Eintrag. In reinen Textfeldern erklärt das Menü die Einschränkung. Ausgewählte Dateien bleiben im Browser. Der Dummy überträgt sie nicht und prüft keine echten Modellfähigkeiten. Der gelesene Stand von #372 hat „Aus Minimap“ bereits in Stufe 1. Im Zielbild folgt es erst später und nur für Claude, Codex und Ollama (246).
- **Speicherung.** Der Knopf „Neu laden“ spielt den Wiedereinstieg mit Text und der Warnung vor Verlust von Anhängen nach. Ein echtes Neuladen im Browser liest die Kennung, startet aber mit frischen Beispieldaten. Änderungen, Entwürfe und die Warteschlange leben nur in der geöffneten Seite.
- **Rechner und Dienste.** Kopplung, Antworten, Rechte, Aktivitätszahlen, Git, Autopilot und Veröffentlichungen sind simuliert. Die Bestätigung am Rechner ist ein Beispielknopf. Es gibt keine echten Issues, Links zu neuen Issues oder GitHub-Aktionen. Die Beispiele zeigen die Wege und wichtige Fehlerfälle, keine konkurrierenden Änderungen in mehreren Arbeitskopien.
- **Umfang.** Die Oberfläche zeigt Deutsch im dunklen Design. Das Anlegen neuer Querverweise, freies Sortieren der Arbeitsstände, das Priorisieren und Archivieren von Features und das Ändern der PR-Stufe aus #387 bleiben außerhalb der zwölf Wege.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `Prototype.vue`, `Phone.vue` | Testmenü, Rahmen und Zuordnung der Ansichten |
| `map.ts`, `flows.ts` | Kennungen, Stand und Startdaten der zwölf Abläufe |
| `data.ts`, `store.ts`, `gestures.ts` | Beispieldaten, Navigation, Wiedereinstieg und Gesten |
| `views/`, `parts/` | Seiten und [wiederverwendbare Komponenten](../../specs/zielbild/design-system.md) |
| `theme.mjs`, `theme.css`, `system/` | Theme und Beispiele zum [Styleguide](../../specs/zielbild/styleguide.md) |
