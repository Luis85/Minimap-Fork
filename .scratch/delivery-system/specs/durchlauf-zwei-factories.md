# Erster Durchlauf mit zwei Cloud-Factories

Vorbereitung vom 1. Januar 2027 · Ticket [47](../issues/47-durchlauf-zwei-factories.md) · noch nicht gestartet

## Worum es geht

Zwei Cloud-Sessions in zwei Konten nehmen sich je ein kleines echtes Ticket und liefern es, ohne dass der Nutzer Aufträge weiterreicht. So zeigt sich, was dem Ablauf fehlt, bevor eine Oberfläche dafür entsteht. Grundlage ist die Anleitung `.claude/skills/session-channel/references/factories.md`.

**Gelungen ist es,** wenn beide Tickets als Entwurf mit grüner CI vorliegen, keines doppelt genommen wurde und jede Rückfrage den Nutzer über die Main-Factory erreicht hat. **Auch ein Abbruch ist ein Ergebnis,** wenn danach feststeht, woran es lag.

## Voraussetzungen

1. #472 ist in `main` des Hauptprojekts, und `main` im Fork steht auf demselben Commit.
2. Basis ist `main` mit #472. #42 und #50 müssen dafür nicht in `main` sein: Der Startprompt holt die Anleitung fest aus dem geprüften Commit `79fcdc2763`, den Befehl aus dem Branch des Kanals. So zeigen die Entwürfe nur ihr Ticket.
3. Beide Konten haben Schreibrecht im Fork und die Cloud-Umgebung „Minimap“, nicht „Default“.
4. Der Nutzer gibt in beiden Sessions Start und Kontingent frei.

## Aufbau

| Rolle | Wer | Aufgabe |
| --- | --- | --- |
| `main-factory` | die Orchestrator-Session des Nutzers | ordnet die Liste, beantwortet Fragen mit dem Nutzer, holt sein Ja zum Merge |
| `factory-a`, `factory-b` | je eine frische Session in einem eigenen Konto | nehmen, bauen, prüfen, liefern |

- **Kanal:** ein eigener Branch `factory-durchlauf` im Fork, damit der laufende Kanal unberührt bleibt. Angelegt am 1. Januar 2027 mit dem Ja des Nutzers, die Liste ist noch gesperrt. Wer schon in einem anderen Kanal angemeldet ist, meldet sich aus einem eigenen Worktree an; sonst überschreibt die Anmeldung Befehl und Einstellung des ersten. `koordination/factory-durchlauf` geht nicht: Git erlaubt keinen Branch unterhalb von `koordination`, solange es den laufenden Kanal unter diesem Namen gibt.
- **Repository:** Anspruch und Lieferung gehen in den Fork. Ins Hauptprojekt überträgt die Main-Factory zusammen mit dem Integration Manager. Wer überträgt, hat nicht selbst gebaut. Vorher prüft der Delivery Manager jede der beiden Lieferungen unabhängig.
- **Liste:** kosten/14 (Abzweigung erkennt Kopien am Zeitstempel) und whiteboards/14 (sehr tief verschachtelte Gruppen leeren die Seitenleiste), vorgeschlagen von der Inbox und dort vorgemerkt. Bedingungen waren: klein, ohne gemeinsame Datei, außerhalb der Bereiche von Codex, ohne neue Oberfläche, unter Linux vollständig prüfbar.

### Die Liste zum Start

| Arbeit | Nutzen | Anspruch | Hinweis |
| --- | --- | --- | --- |
| kosten/14 | Kosten abgezweigter Sessions stimmen | `ticket/kosten-14` | Die erfundene Fixture aus dem ersten Kriterium genügt. Das genannte Transkript liegt auf einem fremden Rechner; verlang keines vom Nutzer. Der Blocker kosten/12 liegt in `main`. |
| whiteboards/14 | Eine beschädigte Datei leert die Seitenleiste nicht mehr | `ticket/whiteboards-14` | Das zweite Kriterium nennt drei Leser. Miss alle drei. |

**Reserve,** nur in der Liste, wenn eines ausfällt: kosten/16 (zwei Rechner teilen nie dieselbe Kennung), Anspruch `ticket/kosten-16`. Hinweis: Dieselbe Kennung steht im Anspruch auf einen Pull Request (workflows/85); die Nutzung dort mitprüfen. `docs/agents/issue-tracker.md` ändern auch andere. Blocker und Code hat die Inbox geprüft.

Repository ist der Fork. Die Basis, der Commit von `main` nach #472, kommt beim Start dazu.

Die Rollendatei ist das Beispiel aus der Anleitung, mit dieser Aufgabe je Subfactory: „Nimmt das Oberste aus AUFTRAGSLISTE.md und liefert es nach references/factories.md des Skills session-channel.“

## Der Startprompt

`einrichten` gibt den Prompt für alle aus. Davor stellt der Nutzer diesen Absatz, für das zweite Konto mit `factory-b`:

````
Du bist **factory-a**. Lies zuerst CLAUDE.md und die Anleitung für Factories in ihrer geprüften Fassung:

```sh
git fetch https://github.com/Luis85/Minimap-Fork delivery-system/t-vertrag-kanal-und-factories
git show 79fcdc276333a66ef21d678eec398f10abd63fff:.claude/skills/session-channel/references/factories.md
```

**Vor dem ersten Ticket:** Leg im Fork den Branch `probe/factory-a` an. Prüf Node 24, Git ab 2.45, freien Speicher und `npm ci` in deinem Worktree. Fehlt etwas, sag es mir und nimm noch nichts.

**Dann** nimm genau ein Ticket aus der Liste im Kanal, sobald dort eine Basis steht. Bau es, lass es von jemandem prüfen, der nicht gebaut hat, und liefere es als Entwurf im Fork. Führ dein Journal mit Uhrzeiten: angemeldet, belegt, geliefert, jeder Eingriff von mir, was nicht prüfbar war, verbrauchtes Kontingent, soweit du es siehst. Danach hör auf.

**Du darfst** im Fork `probe/factory-a`, den Branch deines Tickets und den Kanal pushen und einen Entwurf öffnen. Mergen und löschen darfst du nicht, im Hauptprojekt nichts. Brauchst du eine Entscheidung, frag `main-factory` im Kanal, nicht mich hier.
````

## Was wir festhalten

Je Session in ihrem Journal, mit Uhrzeit:

- Startprompt eingefügt, angemeldet, Ticket belegt, geliefert
- jedes Mal, wenn der Nutzer in der Cloud-Session selbst eingreifen musste, und warum
- jede Frage und wie lange sie wartete
- was nicht prüfbar war
- verbrauchtes Kontingent, soweit die Session oder das Konto es anzeigt

## Kontingent

Eine Zahl kann ich nicht belegen: Gemessene Werte für ein einzelnes Ticket in einer frischen Cloud-Session gibt es hier nicht. Die Grenze ist deshalb die Menge, ein Ticket je Konto, höchstens ein Umsetzer zugleich und danach Schluss. Der Durchlauf liefert die erste Zahl.

## Abbrechen

Der Nutzer oder die Main-Factory hält mit `pausieren` an. Kommt eine Session nach zwei Stunden nicht bis zum belegten Ticket, endet der Durchlauf für sie, und der Grund kommt in Ticket [45](../issues/45-subfactory-ausstatten.md).
