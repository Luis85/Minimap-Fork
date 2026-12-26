# 71: Datenordner unter macOS und Windows mit einem nativen Aufruf festhalten

**What to build:** Der Datei-Port hält unter macOS und Windows den geprüften Ordner beim Auflisten, Schreiben und Löschen fest, wie heute schon unter Linux, damit ein getauschter Ordner nicht mehr in Minimaps Datenordner führt. Der Weg ist offen; vorgeschlagen ist: erst messen, dann entscheidet der Nutzer, dann bauen.

**Type:** task

**Blocked by:** 65

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 278, 302

**Anforderungen:** A3, A11

Unter Linux bleibt der Ordner des Ziels offen, und der Zugriff läuft über `/proc/self/fd/<n>` (`heldDoor` in `src/main/adapters/node-files/door.ts`). Für macOS und Windows gibt es das nicht, und Node hat kein `openat`. `watchedDoor` vergleicht dort nur davor und danach. Tauscht ein anderer Prozess dazwischen einen Ordner gegen einen Verweis, kann eine Liste einen Namen aus dem Datenordner nennen, und ein Schreiben oder Löschen kann dort wirken. Dateiinhalte kommen beim Lesen nicht heraus.

Gemessen hat das bisher nur das Review (M2-83), mit `watchedDoor` unter Linux: `writeText` änderte bei 4.000 Aufrufen mindestens zehnmal etwas im Datenordner, `createExclusive` neunmal bei 3.000, `list_dir` nannte viermal in 6.000 Aufrufen einen fremden Namen. Auf macOS und Windows ist nichts davon gelaufen. Der Nutzer nimmt die Lücke vorerst an (E302); dieses Ticket hält darum nichts auf.

**Auslegung, nicht entschieden:** E302 verlangt nur ein eigenes Ticket für einen nativen Aufruf. Die Reihenfolge aus Messung, Gegenüberstellung, ADR und Entscheidung des Nutzers und der Ausgang „die Grenze bleibt“ sind ein Vorschlag des Autors; die Triage bestätigt oder ändert ihn.

## Abnahmekriterien

- [ ] Gemessen auf macOS und Windows: wie oft Auflisten, Schreiben, Anlegen, Verschieben und Löschen bei einem Tausch im Datenordner ankommen, und was die Handlungen heute kosten. Zahlen, System und Vorgehen stehen im Ticket.
  - Prüfung: review · Messung mit einem zweiten Prozess, der Ordner und Verweis tauscht, je System · manual
- [ ] Die möglichen Wege stehen mit Vor- und Nachteilen im Ticket: nativer Aufruf aus eigenem Code, aus einer Abhängigkeit, über ein Hilfsprogramm, oder die Grenze bleibt. Je Weg: ob er die Lücke auf dem System schließt, Folgen für Paket, Signatur und Bau, Pflege. Mindestens der empfohlene ist auf beiden Systemen erprobt.
  - Prüfung: review · Gegenüberstellung mit Probelauf · manual
- [ ] Braucht der Weg eine neue Abhängigkeit oder nativen Code, liegt dem Nutzer vor dem Bau ein ADR als Vorschlag vor. Ohne seine Entscheidung wird nichts davon eingebaut.
  - Prüfung: critical · ADR und Entscheidung des Nutzers, mit Datum im Ticket · manual
- [ ] Nach dem Bau trifft unter macOS und Windows kein Auflisten, Schreiben, Anlegen, Verschieben oder Löschen den Datenordner, wenn ein Ordner währenddessen getauscht wird. Entfällt, wenn der Nutzer die Grenze behält.
  - Prüfung: critical · Plattformtest je System und Handlung mit derselben Messung wie oben: null Treffer · manual
- [ ] Die Dokumente nennen den neuen Stand: `docs/architecture.md`, der Kopf von `door.ts` und „Nicht abgedeckt“ in [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md).
  - Prüfung: standard · Dokumente im Diff · manual

## Comments

- 2026-12-26: Angelegt nach E302 (`az65-openat`, Befund M2-83 aus `.scratch/architecture/reviews/m2-datenordner.md`, Branch `pr-369/reviews-m2`). `needs-triage`, weil der Weg offen ist und die Messung einen Mac und einen Windows-Rechner braucht; zählt bis dahin nicht zum Bausatz.

### Entscheidung offen · 26. Dezember 2026

**Frage an den Nutzer.** Soll nach einem Probelauf auf beiden Systemen ein eigener nativer Adapter hinter dem bestehenden Datei-Port entstehen oder bleibt die in E302 angenommene Grenze bestehen? Ich empfehle den Adapter nur bei erfolgreichem Probelauf. Bis dahin bleibt die Grenze dokumentiert. Kein Einbau ohne ausdrückliche Entscheidung.

**ADR-Entwurf.** Die Prüfung und der anschließende Zugriff müssen sich auf denselben geöffneten Ordner beziehen. Alle fünf Handlungen müssen das gewährleisten. Die Aufrufer und die Regeln für den Datenordner bleiben unverändert. Kann der Adapter den Ort nicht belegen, verweigert er den Zugriff. Linux behält den vorhandenen Weg.

| Weg | Schutz und Folgen |
| --- | --- |
| Eigener nativer Adapter | Kann die Lücke schließen, wenn er alle Handlungen an den gehaltenen Ordner bindet. Eigene Builds und Tests je Architektur, Binärmodul mit der App paketieren und signieren. Pflege der Plattformaufrufe und der Electron-Kompatibilität im Projekt. |
| Abhängigkeit | Nur geeignet bei denselben Garantien für alle Handlungen auf beiden Systemen. Vorhandene Builds können Aufwand sparen. Herkunft, Aktualisierung, Signatur und Kompatibilität der Binärdateien bleiben zu prüfen. |
| Hilfsprogramm | Kann Prüfung und Zugriff in einem Prozess zusammenhalten. Separater Build, Signatur, Verteilung und Versionsabgleich. Zusätzliche Prozess- und Kommunikationskosten. |
| Bisherige Grenze | Kein neuer Build und keine zusätzliche Signatur. Der Vergleich vor und nach dem Zugriff kann eine zwischenzeitliche Umleitung nicht ausschließen. |

### Windows-Probe · 26. Dezember 2026

Windows 11 Pro, Node 24.20.0, Stand `b598d314a6`. In einem leeren lokalen Testordner arbeitete der Datei-Port über die Sicht `recipient`. Ein separater Prozess hielt im zweiten Durchgang den Ordner mit `CreateFileW` offen (Verzeichnis auflisten und Attribute lesen, Lesen und Schreiben teilen, Löschen nicht teilen). Umbenennen war dann mit Windows-Fehler 32 gesperrt und nach Freigabe möglich. Nur mit dem Recht zum Lesen der Attribute war die Umbenennung dagegen möglich. Der Versuch blieb außerhalb des Produkts.

Median in Millisekunden je Aufruf, fünf Durchgänge zum Aufwärmen, danach je 50 erfolgreiche Aufrufe, andere Prüfungen liefen gleichzeitig. Der Griff war für die ganze Reihe offen, seine Einrichtung ist nicht mitgemessen.

| Handlung | Heute | Mit offenem Griff |
| --- | ---: | ---: |
| Auflisten | 4,62 | 4,70 |
| Anlegen | 10,46 | 11,28 |
| Schreiben | 9,82 | 9,83 |
| Verschiebeprobe (`probeMove`) | 6,37 | 6,72 |
| Löschen | 5,34 | 5,45 |

Das ist eine Funktionsprobe der Sperre an einem einzelnen Ordner. Sie belegt weder die gesamte Pfadkette noch eine Trefferquote bei gleichzeitigem Tausch. Diese Messung und die Probe auf macOS fehlen. Keine Abhängigkeit und kein nativer Code eingebaut.

- 2026-12-26 (Entscheidung des Nutzers): Die Grenze aus E302 bleibt vorerst. Über den nativen Adapter entscheidet er erst nach einer Probe auf macOS und Windows (E310). Das Ticket parkt bis dahin.
