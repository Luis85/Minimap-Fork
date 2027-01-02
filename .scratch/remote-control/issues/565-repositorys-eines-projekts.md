# 565: Die Repositorys eines Projekts in den Einstellungen am Handy verwalten

**What to build:** In den Einstellungen am Handy steht je Projekt, welche Repositorys dazugehören: ein Hauptrepo und beliebig viele Nebenrepos, jedes mit Name, Ort und Zweck.

**Type:** task

**Status:** needs-triage

Verwandt: 290 (Ereignisse verknüpfter Forks, setzt hierauf auf), 566 (Factory verknüpfen), 563 (Recht je Gerät), git-integration/33 (mehrere Wurzeln)

## Anlass

Der Nutzer am 01.01.2027: „Wir müssen in Minimap Mobile auch möglich machen weitere Repos neben dem Hauptrepo dem jeweiligen Projekt in den Settings zufügen zu können. Ich brauche in den Settings einen Abschnitt für das Repository Management. Hier kann ich Haupt Repo und Nebenrepos und ihren Zweck hinterlegen und konfigurieren. Dadurch können wir auch ein repo an eine factory verknüpfen“

**Nutzen:** Wer mit Fork und Original oder mit mehreren Repositorys an einem Produkt arbeitet, hält an einer Stelle fest, welches wofür da ist. Menschen, Agenten und Factories meinen dann dasselbe.

## Befund

Gelesen auf `main` `b12968a31a`:

- Ein Projekt gehört heute zu genau einem Repository, dem aus `origin` (290). Eine Liste weiterer gibt es nicht.
- „Projekt“ meint im Glossar den Inhalt eines Ordners. Ein Projekt mit mehreren Repositorys kennt es nicht.
- Für Azure DevOps gibt es schon ein Muster: Die Verbindung steht geteilt im Projekt, und jeder Rechner bestätigt sie einmal, bevor etwas dorthin geht (**Azure-DevOps-Verbindung** in `GLOSSARY.md`).

## Vorschlag

- **Ein Repository ist ein Git-Ort:** ein Ordner, ein eigener Server oder GitHub. GitHub ist eine Art davon, keine Voraussetzung.
- **Hauptrepo ist eine Rolle.** Es muss nicht das sein, aus dem der Ordner stammt: Wer in einem Fork arbeitet, kann das Original als Hauptrepo führen.
- **Zweck:** Auswahl (Original, Fork, Website, Abgleichsziel, Dokumentation, Bibliothek, Anderes) und ein freier Satz.
- **Ablage, klärt der Solution Architekt:** Name, Zweck und Adresse geteilt im Projekt, lokale Pfade und Bestätigung nur auf dem Rechner.

## Abnahmekriterien

- [ ] Der Abschnitt „Repositorys“ zeigt je Projekt das Hauptrepo und die Nebenrepos mit Name, Ort, Zweck und ob sie erreichbar sind, als Wort.
  - Prüfung: standard · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Ein Nebenrepo lässt sich hinzufügen, ändern und entfernen, und die Rolle Hauptrepo lässt sich wechseln. Es gibt immer genau eines, außer das Projekt hat kein Repository; dann steht das da.
  - Prüfung: standard · Test am Hauptprozess, Komponententest
- [ ] Hinzufügen, Ändern, Entfernen und Wechseln ändern nur diese Liste: kein Git-Remote, kein Klon, kein Branch, nichts auf einem Server. Entfernen löscht kein Repository.
  - Prüfung: critical · Test am Hauptprozess mit echtem Git
- [ ] Es geht mit einem lokalen Ordner und einem eigenen Git-Server, ohne GitHub und ohne Internet.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Ein Eintrag gibt niemandem ein Recht. Lesen, Schreiben und Pushen dorthin bleiben eigene Freigaben, anfangs aus.
  - Prüfung: critical · Test am Hauptprozess, unabhängige Sicherheitsprüfung
- [ ] Ändern darf nur ein Mensch, am Handy nur mit eigenem Recht des Geräts. Ein Agent kann die Liste lesen, aber nicht ändern.
  - Prüfung: critical · Test je Aufrufer
- [ ] Enthält eine Adresse Zugangsdaten, nimmt Minimap sie nicht an und sagt, warum. Auch im Protokoll und in der Anzeige stehen nie welche.
  - Prüfung: critical · Test je Form der Adresse
- [ ] Lokale Pfade bleiben auf dem Rechner und stehen in keiner geteilten Datei. Einen geteilten Eintrag von jemand anderem benutzt Minimap erst, wenn er auf diesem Rechner bestätigt ist.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Ändert sich die Adresse eines Eintrags, gilt die Bestätigung nicht mehr, und Rechte für die alte Adresse gelten nicht für die neue. Bis ein Mensch neu bestätigt, geht nichts dorthin.
  - Prüfung: critical · Test am Hauptprozess, unabhängige Sicherheitsprüfung
- [ ] Landet ein Eintrag in einer geteilten Datei, sagt die Oberfläche das vor dem Speichern: In einem öffentlichen Projekt ist die Adresse dann für alle zu sehen.
  - Prüfung: critical · Komponententest
- [ ] Ob ein Repository erreichbar ist, prüft Minimap erst beim Öffnen des Abschnitts oder auf Tippen, mit Zeitgrenze und ohne Anmeldefenster.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Ändern zwei Geräte zugleich, geht nichts still verloren.
  - Prüfung: critical · Test am Hauptprozess
- [ ] App und Server ohne Fenster verhalten sich gleich; am Rechner ist dieselbe Liste zu sehen.
  - Prüfung: standard · Paritätstest

## Nicht in diesem Schritt

Backlog, Pull Requests und Chats über mehrere Repositorys, Klonen, Abgleich zwischen Fork und Original, Ereignisse (290).

## Comments

- 01.01.2027, Product Manager: Angelegt nach dem Wunsch des Nutzers, über den Orchestrator gemeldet. Den Rang entscheidet der Nutzer.
- 01.01.2027, Product Manager: Vor dem Bau: Ablage und der Begriff „Projekt“ durch den Solution Architekten, dann ein Clickdummy. Ob „ändern“ am Handy das Recht aus 563 oder ein eigenes braucht, ist offen; Vorschlag: ein eigenes, weil es nichts mit Freigeben zu tun hat.
- 01.01.2027, Product Manager: Hinweis zu öffentlichen Adressen ergänzt, nach einem Einwand des Product Owners des Delivery Systems.
- 02.01.2027, Product Manager: Vorschlag des Solution Architekten zur Ablage, noch nicht beschlossen: eine versionierte `.minimap/repositories.json` im Hauptordner mit stabiler ID, Name, Zweck und Adresse ohne Zugangsdaten; genau eine `primaryId` nennt das Hauptrepo, unabhängig von `origin`. Lokale Pfade, Konto und Bestätigung bleiben je Rechner im Profil. Daraus kommt das neue Kriterium zur geänderten Adresse.
