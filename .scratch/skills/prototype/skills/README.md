# Skills bearbeiten und verwalten ausprobieren

Clickdummy zu [04](../../issues/04-clickdummy.md), nach dem [Nutzerweg](../../research/nutzerweg/nutzerweg.md) und D1 bis D18 der [Spezifikation](../../spec.md).

- Mit Neuladen: `npm run clickdummy -- skills/skills`, dann die Adresse aus der Ausgabe.
- Ohne Server: `npm run clickdummy:build -- skills/skills` schreibt `dist/clickdummy.html` (nicht im Repo).

## Durchklicken

1. `#session`: **⋯ › Notiz zum Skill …**, Text schreiben, Cmd+Enter.
2. Links im Ribbon auf **Skills** wechseln: `release-notes` hat eine Notiz mehr. **Zu verbessern** zeigt nur Skills mit Notizen, Abweichung oder fehlendem Verweis.
3. In der Übersicht oder der Seitenleiste einen Skill öffnen, Text ändern, **Verweis einfügen**, Notiz auf **Erledigt**, **Speichern**. Unter dem Namen stehen die geschriebenen Dateien.
4. **Freigabe hinzufügen …**, dann speichern: Jetzt kommt die Vorschau. `Bash` ohne Eingrenzung verlangt ein Häkchen.
5. `api-doku` öffnen: Die Fassungen weichen ab, der Text ist bis zur Entscheidung nur lesbar.

## Hash-Links

| Hash | Was |
|---|---|
| `#uebersicht`, `#braucht-arbeit` | Übersicht, alle oder nur zu verbessernde Skills |
| `#neu` | Skill anlegen |
| `#editor`, `#verweis`, `#freigabe`, `#vorschau` | Editor und seine Dialoge |
| `#abweichend` | zwei Fassungen vergleichen, übernehmen, zusammenführen |
| `#aus-workflow` | Workflow-Skill, nur lesbar |
| `#loeschen` | Löschen mit Folgen |
| `#session`, `#notiz` | Notiz aus der Session |
| `&leer`, `&lange-namen`, `&last` | keine Skills, lange Namen, 51 Skills |

## Echt und erfunden

- **Echt:** Markdown-Editor, Unterschiede, Dialograhmen, Menüs, Knöpfe, Farben und Abstände der App. Verweise und eingebettete Befehle liest der Clickdummy aus dem Text.
- **Erfunden:** alle Skills, Zahlen und Notizen. Die Session ist nur angedeutet. „Im Explorer zeigen“, „Workflow öffnen“ und das Anklicken von Verweisen, Begleitdateien und Sessions tun nichts.
- **Vorläufig:** Ribbon und Seitenleiste sind nachgebildet, nur Workspace und Skills reagieren; das Symbol für „Skills“ ist geliehen. Ein Klick auf das gewählte Symbol klappt die Seitenleiste ein.
- **Fehlt:** Zuordnung eines vorhandenen Skills zu einem weiteren Agenten (D7), Begleitdateien bearbeiten, Konflikt mit einer Änderung von außen, Aufwand je Skill, englische Texte. Die Texte stehen noch in den Entwürfen, nicht im Katalog.
