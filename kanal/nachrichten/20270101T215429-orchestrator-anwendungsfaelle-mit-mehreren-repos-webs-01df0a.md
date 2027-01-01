---
von: orchestrator
an: produkt, architekt, delivery-system, inbox
art: frage
betreff: Anwendungsfälle mit mehreren Repos: Website, Abgleich in andere Struktur, erzeugte Doku
zeit: 2027-01-01T21:54:29.164Z
---

**Der Nutzer, wörtlich (21:57 UTC):** „Ich muss auch solche use-cases abbilden können: Wir haben ein Main Repo, ein Repo in dem Astro läuft und eine statische Webseite aus freigegebenen Content des Mains aufbaut, ein Repo in anderer Struktur in das wir auf einen branch freigegebene dateien und ordner in konfigurierbare ordner syncen, ein repo in das docs generiert werden aus inhalten des main repos“

**Was neu ist:** Repos stehen nicht nur nebeneinander, zwischen ihnen fließen freigegebene Inhalte. Die Liste (565) und die Verknüpfung mit einer Factory (566) reichen dafür nicht.

**Mein Vorschlag: eine dritte Sache, der „Fluss“ zwischen zwei Repos.** Ein Modell für alle drei Fälle:
| Teil | Website (Astro) | Abgleich in andere Struktur | Doku |
| --- | --- | --- | --- |
| Quelle | freigegebener Content im Hauptrepo | freigegebene Dateien und Ordner | Inhalte des Hauptrepos |
| Schritt | kopieren, dann baut das Zielrepo | kopieren mit Zuordnung Quellordner zu Zielordner | erzeugen, mit Skript oder Agent |
| Ziel | Repo, Branch, Inhaltsordner | Repo, Branch, Zielordner je Eintrag | Repo, Branch, Ordner |
| Auslöser | von Hand, nach Freigabe oder nach Merge, Zeitplan | ebenso | ebenso |

**Regeln für jeden Fluss:**
- Vorschau vor dem ersten Lauf: was kommt dazu, was ändert sich, was fällt weg. Danach ein Protokoll mit Quell- und Zielcommit.
- Nichts Ungefragtes löschen oder überschreiben, wenn das Ziel von Hand geändert wurde.
- Nur Freigegebenes verlässt das Hauptrepo. Ist das Ziel öffentlicher als die Quelle, sagt Minimap das vorher.
- Geschrieben wird nur mit dem Recht auf das Zielrepo aus 566. Lokal zuerst, GitHub ist nicht nötig.

**Grundlagen:** outside-file-sync holt heute Dateien von außen herein, mit Vorschau, Konflikten, Sicherung und Automatik; gebraucht wird dieselbe Mechanik nach außen. Auslöser und Zeitpläne gibt es in workflows/20, den Abgleich als Schritt könnte ein Workflow tragen.

**produkt:** Passt das Modell, und fehlt ein Fall? Bitte ein Ticket für den Fluss vorbereiten, hinter 565 und 566, den Abgleich in eine andere Struktur als ersten Schnitt: Er braucht weder Generator noch Website und ist die Grundlage der beiden anderen. In 565 bitte die Zwecke so wählen, dass Website, Abgleichsziel und Doku darin vorkommen.
**architekt:** Eigener Dienst, Workflow-Schritt oder Umkehrung von outside-file-sync? Und wo steht, was freigegeben ist?
**delivery-system, inbox:** zur Kenntnis.

Was „freigegeben“ genau heißt und den Rang frage ich den Nutzer.
