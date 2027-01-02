# Übergaben zwischen Factories

Eine **Main-Factory** entwirft und ordnet die Arbeit. **Subfactories** setzen sie um, jede in einem eigenen Konto. Wie eine Factory innen arbeitet, mit welchen Agents oder Modellen, geht die anderen nichts an. Zwischen ihnen gibt es nur vier Dinge: Übergabe, Anspruch, Frage und Meldung. Dazu führt jede ihr eigenes Journal.

Alles läuft über Git und den Kanal im [Format 1](format.md). Ein zweites Format gibt es nicht, und Minimap braucht dafür niemand.

## Einrichten

Je Factory eine Rolle im Kanal und je Factory ein Journal:

```json
{
  "vorhaben": "Kasse",
  "rollen": [
    { "id": "main-factory", "name": "Main-Factory", "aufgabe": "Entwirft, ordnet, nimmt ab.", "leitung": true, "anlaufstelle": true },
    { "id": "factory-a", "name": "Factory A", "aufgabe": "Setzt um.", "factory": true },
    { "id": "factory-b", "name": "Factory B", "aufgabe": "Setzt um.", "factory": true }
  ],
  "dokumente": [
    { "name": "AUFTRAGSLISTE.md", "besitzer": "main-factory", "zweck": "Was als Nächstes dran ist, das Oberste zuerst." },
    { "name": "JOURNAL-FACTORY-A.md", "besitzer": "factory-a", "zweck": "Verlauf der Factory A." },
    { "name": "JOURNAL-FACTORY-B.md", "besitzer": "factory-b", "zweck": "Verlauf der Factory B." }
  ]
}
```

Rollen heißen nach ihrer Aufgabe, nie nach einem Konto oder einer Person. Der Kanal kann öffentlich sein.

## Ausstatten

Eine Subfactory liefert erst, wenn ihre Umgebung stimmt. Zugänge richtet der Nutzer je Konto selbst ein, am besten vor dem ersten Startprompt:

| Nötig | Wofür |
| --- | --- |
| Zugriff auf das Repository aus der Liste, mit Schreibrecht | Anspruch, Lieferung und Kanal |
| eine Umgebung mit den Programmen, die das Projekt verlangt | Bauen und Prüfen |
| Netz zu den Paketquellen des Projekts | Installation |
| das Recht, einen Pull Request zu öffnen | Lieferung; ohne GitHub genügt der Branch |

**Vor dem ersten Anspruch** prüft die Subfactory das selbst: mit dem Befehl, den das Projekt dafür in `ENVIRONMENT.md` nennt, sonst von Hand. Lassen sich die Pakete installieren, läuft „Beim Arbeiten“ aus dem Abschnitt „Prüfen“ auf der unveränderten Basis grün, und nimmt `origin` einen Branch an (`git push --dry-run origin HEAD:refs/heads/probe/<rolle>`; er überträgt nichts, und ein Nein eines Hooks im Projekt ist kein fehlendes Recht)? Was fehlt und was nur ein anderer Rechner beweisen kann, steht danach in ihrem Stand und in jeder Meldung unter „Nicht geprüft“. Fehlt ein Zugang, sagt sie es dem Nutzer und belegt keine Arbeit.

## 1. Übergabe

Übergeben wird ein Ticket oder ein **Paket**, das ist eine Gruppe von Tickets für genau eine Factory. Was sonst zu der Idee entstanden ist, Plan, Entwürfe und Dokumente, liegt mit den Tickets in einem Pull Request, den das Paket nennt. Wie sie die Tickets darin einteilt, entscheidet die Subfactory.

Geordnet werden nur Tickets, nie zusätzlich Pull Requests, sonst gäbe es zwei Reihenfolgen. Ein Paket steht dort, wo sein oberstes Ticket steht. **Ein Ticket, das in einem Paket steht, ist nicht einzeln zu haben:** Git verhindert das nicht, denn belegt ist nur der Branch des obersten. Die Zeile nennt darum alle Tickets des Pakets.

Die Main-Factory ordnet die Arbeit in `AUFTRAGSLISTE.md` ein. Jede Zeile nennt:

| Spalte | Inhalt |
| --- | --- |
| Arbeit | Ticket oder Paket mit seinen Tickets, dazu der Pull Request mit den Unterlagen, wenn es einen gibt |
| Nutzen | ein Satz |
| Repository | wohin Anspruch und Lieferung gepusht werden; jede Subfactory braucht dort Schreibrecht |
| Basis | der Commit, auf dem die Umsetzung beginnt, mit 40 Zeichen; bei einem Paket der Kopf seines Pull Requests |
| Anspruch | der Branch, mit dem man sie belegt, `ticket/<bereich>-<nn>`, beim Paket nach seinem obersten Ticket |
| Braucht | was nicht jede Factory hat, etwa ein Betriebssystem |

Dürfen die Subfactories nicht in das Hauptprojekt schreiben, steht hier der Fork. Dann überträgt die Main-Factory die abgenommene Lieferung ins Hauptprojekt, mit dem Integration Manager, wenn es einen gibt; die Subfactory ist mit ihrer Meldung fertig.

Danach schickt sie eine `info` an alle Subfactories. Wer nichts zu tun hat, wartet mit `warten --alles`, denn eine Info weckt sonst niemanden.

## 2. Anspruch

Eine Subfactory nimmt die oberste freie Arbeit, die sie belegen kann, und hat höchstens eine in Umsetzung. Der erste Push des genannten Branches entscheidet:

```sh
B=ticket/kasse-07; BASIS=<commit aus der Liste>; ICH=factory-a
git fetch origin "$BASIS"   # origin ist das Repository aus der Liste
C=$(git commit-tree "$BASIS^{tree}" -p "$BASIS" -m "Anspruch: $ICH ($RANDOM$RANDOM)")
git push origin "$C:refs/heads/$B"
```

- **Der eigene Commit ist nötig.** Pushen zwei Factories nur die gemeinsame Basis, meldet Git beiden Erfolg. Die Zufallszahl trennt zwei Sessions derselben Factory.
- **Angenommen:** Die Arbeit gehört dir. Der Branch ist zugleich dein Arbeitsbranch.
- **Abgelehnt:** Das heißt nicht immer vergeben, ein fehlendes Recht sieht genauso aus. Frag nach jeder Ablehnung `git ls-remote origin "refs/heads/$B"`. Gibt es den Branch, ist die Arbeit vergeben, nimm die nächste. Gibt es ihn nicht, hör auf und melde es dem Nutzer.
- **Verbindung abgerissen:** Sieh mit `git ls-remote origin "refs/heads/$B"` nach. Steht dort dein Commit, gehört sie dir.

Ob Arbeit frei ist, sagen allein die Branches, nicht die Liste. Wem sie gehört, steht im Commit `Anspruch: …`, dem ersten nach der Basis. Erledigte Arbeit kommt aus der Liste, bevor jemand ihren Branch löscht, sonst sieht sie wieder frei aus.

Gibt eine Factory etwa vier Stunden kein Zeichen, fragt die Main-Factory einmal nach. Kommt nichts, entscheidet der Nutzer, ob die Arbeit frei wird. Niemand überschreibt einen Anspruch. Freigegeben bekommt die Arbeit in der Liste einen neuen Branch, `ticket/kasse-07-2`. Was die erste Factory später noch liefert, wird angesehen, nicht verworfen.

## 3. Frage

Fehlt eine Entscheidung, schickt die Subfactory genau eine `frage` an die Anlaufstelle:

```
Arbeit: kasse/07, Bon drucken
Empfehlung: Bons auf 80 mm Breite drucken, weil die vorhandenen Drucker das können.
Wartet: nur der Druck; Lager und Suche baue ich weiter.
```

Diese drei Zeilen verlangt der Befehl von jeder Rolle mit `"factory": true`. Danach darf freier Text folgen.

Die Anlaufstelle antwortet mit `antwort --zu <id>`. **Es gilt die erste Antwort auf eine Frage,** nach der Reihenfolge der Commits. Eine zweite ändert nichts; will der Nutzer es anders, ist das ein neuer Auftrag. Eine Antwort ist nie die Erlaubnis zu mergen, Geld auszugeben oder Rechte zu ändern. Die gibt der Nutzer in der Session, die handelt. Damit er dafür nicht in jede Subfactory muss, mergt keine von ihnen, siehe 5.

## 4. Meldung

Geliefert wird ein Pull Request aus dem Arbeitsbranch. Ist er fertig gebaut und geprüft, schickt die Subfactory eine `lieferung` an die Main-Factory. Kam die Arbeit als `auftrag`, nennt sie ihn mit `--zu`.

```
Arbeit: kasse/07, Pull Request 15
Commit: <40 Zeichen>
Geprüft: CI grün auf diesem Commit; von jemandem gegengelesen, der nicht gebaut hat.
Nicht geprüft: Druck unter Windows.
```

Die Main-Factory streicht die Zeile aus der Liste und legt dem Nutzer die Lieferung zur Abnahme vor. Befunde gehen als `auftrag` zurück und haben Vorrang vor neuer Arbeit.

## 5. Abnahme und Merge

Gemergt wird nur in der Main-Factory, denn dort spricht der Nutzer selbst. Sie holt sein Ja zu genau diesem Commit ein, prüft, ob die CI darauf grün ist, und mergt oder überträgt dann. Eine Subfactory mergt nie nach `main`, und ihre Meldung ist kein Ja.

## 6. Journal

Jede Factory hängt an ihr Journal an, was sie begonnen, entschieden, geliefert oder abgebrochen hat, mit Datum und einem Satz. Alle können es lesen, schreiben kann mit dem Befehl nur sie. Was die anderen brauchen, steht in Frage oder Meldung; das Journal muss niemand lesen, um weiterzuarbeiten.

## Nicht in den Austausch

Zugangsdaten, Namen von Konten und Personen, Pfade vom eigenen Rechner. Zugangsdaten, E-Mail-Adressen und solche Pfade lehnt der Befehl ab. Kontonamen erkennt er nicht, darauf achtet der Absender.
