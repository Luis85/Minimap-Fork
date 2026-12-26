# Release Readiness: Übersicht

Ein Paket geht erst ins Hauptprojekt, wenn Produkt, UX und Architektur es für denselben Commit freigeben, die Review-Sitzung „frei“ sagt, kein P0 oder P1 offen ist und der Prüfstand für diesen Commit `Entwurf grün` meldet. Eine Freigabe gilt nur für ihren Commit. Ausnahme (Nutzer, 25. Dezember 2026): Ein P0 oder P1, der schon in `main` steckt, hält nicht auf; er bekommt ein eigenes Ticket, und die Freigabe nennt ihn als offen. Dass er in `main` steckt, wird dort nachgewiesen. Was der Umbau verursacht oder verschlimmert, hält weiter. Geführt von der Release-Sitzung; je Paket liegt daneben eine Datei `release-<paket>.md`.

## Umbau (#369), M2, erster Teil „Kern ohne Fenster“: freigegeben

**Commit:** `83620e702cab90e5befe1739cd21a6a74080a7ff` (26. Dezember 2026), Branch `pr-369/freigegeben`. Produkt, UX und Architektur haben diesen Commit am 26. Dezember 2026 je mit einem frischen Prüfer freigegeben, das Review der zwei neuen Commits ebenso. `Entwurf grün` (Lauf 51949585696), Electron E2E unter Linux und Windows samt Paketen (Lauf 51949595563, Linux im zweiten Versuch). Kein P0 oder P1 aus dem Schnitt. `main` `b7c74b58d` und #369 (`4576046ce`) sind enthalten.

**Warum ein neuer Schnitt:** `546abeec3` war freigegeben und wurde vor dem Push angehalten, weil `minimap serve` unter Windows nicht lief. Zwei Commits darauf beheben das. Belege zum Vorgänger: [Prüfung am Schnitt](release-umbau-m2-schnitt.md), [Vorprüfung](release-umbau-m2-vorpruefung.md).

**Offen gesagt:** macOS ist ungeprüft, `minimap.exe serve` aus dem gebauten Paket ebenso. Tickets schreiben geht erst nach Freigabe im Fenster; die Hypothese ist für diesen Schnitt nicht belegt. Kleinere Punkte der Prüfer (doppelter Adapter für die Eingabe, Ursache bei `start-failed`, kein Zeichen während des Starts, 0,5 s späteres Ende unter Windows) kommen danach. Ältere schwere Fehler aus `main` haben inzwischen Tickets: native-pull-requests/34 bis 37 und agent-driven-interactions/84.

**Übertrag:** wartet auf das grüne Licht des Nutzers in der lokalen Sitzung. [Anleitung](uebertrag-369.md), [Beschreibung](pr-369-beschreibung.md).

## Umbau (#369), M1: übertragen

**Commit:** `4576046ce26124dd54c3928e0c73a1d461f89d09`, Branch `pr-369/freigegeben`. Prüfstand #2: `Entwurf grün`, Lauf 51837270091 (Linux). „frei“ der Review-Sitzung: 25. Dezember 2026, 19:55 UTC, `meilenstein-m1-umbau.md` auf `pr-369/reviews`. `main` `b26e44f0d` und der Branch von #369 (`8627f3f87`) sind enthalten. Belege: [Freigabeprüfung und letzte Nachprüfung](release-umbau-m1-schnitt.md).

| Paket | Produkt | UX | Architektur | Review | CI | Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| `agent`: Der mitgelieferte Agent antwortet im Composer | frei | frei | frei | frei | grün | **frei** |
| `kit`: Projekt ohne Minimap abfragen | frei | frei | frei | frei | grün | **frei** |
| `tueren`: Sichere Türen | frei | frei | frei | frei | grün | **frei** |
| `terminal`: Auftrag ins Terminal, Kern abgesichert | frei | frei | frei | frei | grün | **frei** |
| `ecs`: ECS über Katalog, CLI und MCP | frei | frei | frei | frei | grün | **frei** |
| `factory`: Skill und Leitstand, ohne Ticket des Umbaus | frei | frei | frei | frei | grün | **frei** |
| `stand`: der Schnitt als Ganzes | frei | frei | frei | frei | grün | **frei** |

**Gesamtbeschau:** Der Stand ergibt ein stimmiges Produkt und ist der Zielarchitektur näher als `main`: Ein geklontes Projekt lässt sich ohne Minimap lesen, das Produktmodell des Studios geht durch das eine Tor, der mitgelieferte Agent handelt mit eigener Kennung, und Regeln halten `electron` im Adapter. Die Liste der Sonderrechte nennt 144 statt 139 Einträge auf `main`: zwei sind weg, sieben gab es schon und werden erst jetzt gezählt (erweiterungen/63); ihr Abbau ist Schritt 10. Noch nicht erreicht: ein Ablauf ohne Fenster, die Bereiche im Katalog, Einstellungen über die Kommandozeile, der Harness.

**Offen in `main`, hält nach E279 nicht auf** (dort nachgewiesen, hier nicht schlimmer): P0 native-pull-requests/27, 28, 29; P1 azure-devops/20, agent-driven-interactions/82, reliability/17, design-studio/41, agent-inbox/66.

**Offen mit Entscheidung:** sessions/94, Kriterium 2 (E255); dort keinen Haken setzen.

**Nicht geprüft:** macOS, Windows, das gebaute Paket, echte Anbieter und eine echte Azure-DevOps-Organisation, `CI grün` am bereiten Pull Request.

Ältere Urteile auf `683a70344` (alle überholt): [agent](release-agent.md), [kit](release-kit.md), [tueren](release-tueren.md), [terminal](release-terminal.md), [ecs](release-ecs.md).

## Rahmen (#357), M1

Geprüfter Stand: `68afc9ecd9849fea345002b5f8a559ef90aae82c` (25. Dezember 2026), geprüft als Unterschied zu `f7e1724df`: [Nachprüfung](release-rahmen-m1-nachpruefung.md). Prüfstand #3: `Entwurf grün`, Lauf 51795536321.

| Paket | Produkt | UX | Architektur | Review | CI | Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| [`regeln`](release-rahmen-regeln.md): Regel und Listen (16 bis 20) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |
| [`module`](release-rahmen-module.md): Module mit einer Aufgabe (03, 04, 07) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |
| [`dialoge`](release-rahmen-dialoge.md): Ansage, Ladezustand, Fokus (73 bis 75) | frei | frei | frei | frei | grün | **frei** auf `68afc9ecd` |

**Gesamtbeschau:** Stimmig und der Zielarchitektur näher als `main`: Der Rahmen importiert 356-mal in Bereiche statt 395-mal, keine Liste ist gewachsen, neue Verflechtungen fallen auf. Für den Nutzer ändert sich nichts außer dem Fokus nach Dialogen, der jetzt öfter dort landet, wo er war.

**Freigegeben ist der Schnitt `bee4e796d27995f3b5687cf65bb4d0de10d498bd`** (25. Dezember 2026), Branch `pr-357/freigegeben`, Prüfstand #3: `Entwurf grün`, Lauf 51856718776 (Linux). Produkt, UX, Architektur und Review frei, kein P0 oder P1 aus Rahmen oder Umbau; zwölf kleine Befunde (REL-126 bis REL-137), zwei davon nur aus `main`. Belege: [Prüfung am Schnitt](release-rahmen-m1-schnitt.md). Er bringt gegenüber dem Zwischenstand den Umbau `4576046ce`, `main` bis `b7c74b58d` und den Entwurf G5 mit ADR 0060 (vom Nutzer, nur Dokumente).

**Übertragen** am 25. Dezember 2026, 23:55 UTC, im Hauptprojekt nachgesehen: #357 steht auf genau diesem Commit, Entwurf, `main` `b7c74b58d` enthalten. `Entwurf grün` dort (Lauf 51867247184), ohne Konflikte; die Beschreibung ist noch die alte (Schritt 7 der Anleitung). [Anleitung](uebertrag-357.md), [Beschreibung](pr-357-beschreibung.md).

**Offen in `main`, hält nach E279 nicht auf:** dieselben acht Tickets wie beim Umbau.

## Übertrag ins Hauptprojekt

Entscheidung des Nutzers vom 25. Dezember 2026: Die Cloud-Sitzungen bekommen keinen Zugriff auf das Hauptprojekt; eine lokale Sitzung überträgt den freigegebenen Stand. Diese Sitzung pusht darum nicht dorthin. Anleitung: [uebertrag-369.md](uebertrag-369.md), Beschreibung: [pr-369-beschreibung.md](pr-369-beschreibung.md).

Die Idee „Page Widgets“ (`.scratch/page-widgets/`, nur Dokumente) geht mit #369 (Nutzer, 25. Dezember 2026); #357 enthält dieselben Dateien.

Früherer Zwischenstand des Rahmens: `1e693326ddcdea2cac214b92d387f2ffd2b2636b`, Code gleich `68afc9ecd`; überholt durch den Schnitt.

Übertragen:

| Meilenstein | Commit | Wann | Beleg |
| --- | --- | --- | --- |
| Umbau (#369), M1 | `4576046ce26124dd54c3928e0c73a1d461f89d09` | 25. Dezember 2026, durch die lokale Sitzung nach dem grünen Licht des Nutzers | Branch, Beschreibung und `Entwurf grün` (Lauf 51844927900) im Hauptprojekt nachgesehen; unter Windows liefen dort die Plattform-Tests und E2E zu Dateien und Backlog, rot nur testing/104 (Angabe der Beschreibung) |

**Nächster Schnitt des Umbaus (M2):** Basis ist dieser Commit; geprüft wird der Unterschied dazu.
