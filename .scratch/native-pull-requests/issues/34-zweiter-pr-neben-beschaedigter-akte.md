# 34: Neben einer beschädigten Akte lässt sich ein zweiter Pull Request für denselben Branch anlegen

**What to build:** Ist die Akte eines Pull Requests beschädigt, ihr Branch aber noch lesbar, legt Minimap für diesen Branch trotzdem einen zweiten Pull Request an. Danach liegen zwei Akten für denselben Branch da, und nichts weist darauf hin.

**Type:** bug

**Status:** needs-triage

**Blocked by:** 29

## Was passiert

Ist die Akte eines Pull Requests beschädigt, ihr Branch aber noch lesbar, legt Minimap für diesen Branch trotzdem einen zweiten Pull Request an. Danach liegen zwei Akten für denselben Branch da, und nichts weist darauf hin.

Es trifft Akten, die Minimap als Ganzes nicht liest, obwohl die Zeile `branch:` heil ist: eine unbekannte Stufe, eine neuere Fassung (`schema_version: 5`) oder Konfliktmarken um den Titel. Es gibt zwei Wege:

- **Neue Arbeitskopie:** Den Branch gibt es auf diesem Rechner noch nicht, etwa weil nur die Akte mit einem Pull ankam.
- **Vorhandene Arbeitskopie übernehmen:** Der Branch ist in einer freien, dem Arbeitsstand zugeordneten Arbeitskopie ausgecheckt. Beide Akten liegen danach im selben Ordner.

Gibt es den Branch schon und soll eine neue Arbeitskopie entstehen, lehnt Minimap ab. Der Grund lautet dann „Branch bereits belegt. Anderen Namen wählen.“ und nennt die beschädigte Akte nicht.

Ursache: `create` in `src/main/pull-requests/create.ts` sucht einen vorhandenen Pull Request nur mit `p.branch === branch` unter den Einträgen der Liste. Auf `main` steht eine nicht lesbare Akte gar nicht in der Liste, sie zählt nur unter „Nicht lesbare Datensätze“ (`collect` in `src/main/pull-requests/files.ts`). Im Umbau (PR #369) steht sie dort, aber mit `branch: null` (`entry` in `src/main/pull-requests/unread.ts`). Beide Male findet die Suche sie nicht. Die Auswahl der Arbeitskopie (`PrCheckoutChoice.vue`) vergleicht ebenso und bietet den Branch deshalb an.

Liest Minimap den Kopf trotz des Fehlers (einzelne Klammer, doppelter Schlüssel), entsteht kein zweiter Pull Request. Der Grund ist aber auch dort nur `conflict`, ohne Datei und Schaden.

## Was passieren sollte

Entschieden ist es schon (E298 im Plan `.scratch/architecture/specs/zielarchitektur.md`): Ist die Akte beschädigt und ihr Branch lesbar, legt Minimap für diesen Branch keinen zweiten Pull Request an, bis sie repariert ist. Es nennt die beschädigte Datei und den Grund.

Lesbar ist der Branch, wenn die Zeile `branch:` im Kopf heil ist und nicht zwischen Konfliktmarken steht. Das gilt auch, wenn der YAML-Leser das Feld nicht liefert: Stehen Konfliktmarken um den Titel und `branch:` weiter unten, verschmilzt er `stage`, `branch` und `base` zu einem einzigen Schlüssel. Den gelesenen Kopf nach `branch` zu fragen, reicht deshalb nicht.

## Schritte zum Nachstellen

1. In einem Repository ohne Branch `feature/csv` die Akte `.minimap/pull-requests/pr-alt-1234567.md` ablegen, mit `schema_version: 3`, `id: pr-alt-1234567`, `title: Alt`, `stage: quatsch`, `branch: feature/csv` und `base: main`.
2. In Minimap einen neuen Pull Request mit dem Branch `feature/csv` anlegen.
3. Das gelingt. Neben der beschädigten Akte gibt es jetzt eine zweite für `feature/csv`.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über `createPullRequests` mit echter Datei und echtem Git · manual
- [ ] Ist eine Akte beschädigt und ihr Branch lesbar, legt kein Weg der App für ihn einen weiteren Pull Request an, weder mit neuer noch mit übernommener Arbeitskopie. Es entstehen keine Akte, kein Branch und keine Arbeitskopie, keine Zuordnung ändert sich, und die beschädigte Datei bleibt bytegleich.
  - Prüfung: review · Test je Schaden (unbekannte Stufe, neuere Fassung, Konfliktmarken außerhalb der Branchzeile, einzelne Klammer, doppelter Schlüssel) und je Weg, mit der Akte im geöffneten Ordner und in einer anderen Arbeitskopie · manual
- [ ] Wer den Pull Request anlegen will, sieht am Formular die beschädigte Datei und den Grund, in Deutsch und Englisch, statt „Branch bereits belegt. Anderen Namen wählen.“ Seine Eingaben bleiben stehen.
  - Prüfung: standard · Interaktion in der Oberfläche, mit und ohne vorhandenen Branch · manual
- [ ] Nach der Reparatur gilt ohne Neustart wieder die heutige Regel: Ein offener Pull Request belegt seinen Branch, ein gemergter oder geschlossener nicht.
  - Prüfung: standard · Test mit reparierter offener und reparierter gemergter Akte · manual
- [ ] Für jeden anderen Branch lässt sich weiter ein Pull Request anlegen. Der gelesene Branch einer beschädigten Akte verbindet sie nicht mit einem anderen Pull Request, etwa einem von der Plattform.
  - Prüfung: review · Test mit einem Pull Request der Plattform zum selben Branch: Beide Einträge bleiben getrennt · manual

## Comments

26.12.2026 · Aus der Freigabeprüfung am Schnitt des zweiten Meilensteins des Umbaus (`.scratch/architecture/reviews/release-umbau-m2-schnitt.md`, Branch `pr-369/release`), dort Befund REL-153 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Regel hat der Nutzer am 25.12.2026 entschieden (E298, `akte-gesperrt-app`, auch in den Kommentaren von [29](29-app-speichert-fehlerhafte-akte.md)); gebaut ist sie weder in `main` noch im Umbau. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `2c9c947ea`) mit `createPullRequests`, echten Dateien und echtem Git, ohne Oberfläche; ersetzt waren die gemeldete Git-Version und die Liste der freien Ordner. Bei unbekannter Stufe, Fassung 5 und Konfliktmarken um den Titel entstand auf beiden Wegen eine zweite Akte, bei einzelner Klammer und doppeltem Schlüssel nicht. Die Texte im Formular und das Angebot in der Auswahl sind nur gelesen.

26.12.2026 · Blockiert durch 29, weil dort entsteht, wie Minimap eine Akte mit fehlerhaftem YAML zeigt und den Grund nennt. Unbekannte Stufe und neuere Fassung verlangen die Kriterien von 29 nicht: Beides ist gültiges YAML und scheitert erst am Schema (`recordSchema`). Auch den Dateinamen verlangen sie nicht. Fehlt etwas davon, wenn 29 fertig ist, gehört es zu diesem Ticket. Im Umbau deckt `src/main/pull-requests/unread.ts` alle drei Fälle mit Datei und Grund schon ab; dort hält die Sperre nur, bis der Nutzer 29 schließt. Die Regel für das Skript (E295, E296) gehört nicht hierher.

26.12.2026 · E298 unterscheidet nicht, ob die beschädigte Akte offen oder gemergt ist. Nach dem Wortlaut sperrt auch eine gemergte ihren Branch, bis sie repariert ist; so sind die Kriterien geschrieben.
