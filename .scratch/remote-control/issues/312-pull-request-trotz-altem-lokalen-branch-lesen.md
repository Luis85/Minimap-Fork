---
stage: verify
---

# 312: Ein alter lokaler Branch nimmt dem Pull Request Prüfungen und Diskussion

**What to build:** Die Seite eines Pull Requests zeigt den Stand von GitHub, auch wenn der gleichnamige Branch auf dem Rechner älter ist. Eine Abweichung ist ein ruhiger Hinweis, kein Fehler.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-115 · Verwandt: 214 (GitHub kommt nach), 32 und 33 (Backlog aus Git), 313 (App ausgelastet)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer: „das laden der pr detailseite dauert ewig, es wird mir auch ein fehler angezeiht, dass die plattform nicht kompatibel ist“

Dazu passt der Text „The platform has a different version“ („Auf der Plattform steht ein anderer Stand“). Prüfungen und Diskussion fehlen dann.

## Was passieren sollte

Prüfungen, Diskussion und Änderungen von GitHub stehen da. Weicht der Rechner ab, sagt ein kurzer Satz, was das bedeutet.

## Schritte zum Nachstellen

1. Ein Pull Request mit eigenem Eintrag im Projekt, dessen Branch auf dem Rechner liegt.
2. Von einem anders benannten Branch oder Rechner neue Commits in seinen Branch auf GitHub pushen und hier nur holen.
3. Ihn am Handy öffnen.

## Ursache

**Belegt** (Code gelesen, Branches verglichen):

- `compare` in `pr-local.ts` nimmt für Kopf und Ziel zuerst den lokalen Branch (`refs/heads/`), nicht den geholten (`refs/remotes/origin/`).
- Weicht Kopf **oder** Ziel von GitHub ab, gibt `online` in `pr-remote.ts` sofort `differs` zurück und liest Prüfungen und Diskussion gar nicht erst.
- Am 27.12.2026 gegen 22:40 Uhr: Bei #372 stand der lokale Branch auf `a915f23496`, sieben Stunden alt; GitHub und der geholte Stand waren bei `2ad578e29b`. Gepusht wird dort von `halt/277`. Bei #369 weicht der Kopf ebenfalls ab, bei #385, #392, #394, #395, #396 und #399 nur das Ziel.
- „Erneut versuchen“ hilft nicht, weil sich der lokale Branch dadurch nicht bewegt.

**Vermutet:** Der Nutzer meinte diesen Text und einen dieser Pull Requests. Welcher es war, ist nicht belegt.

## Abnahmekriterien

- [x] Ist der lokale Branch nur älter als der auf GitHub, erscheinen Änderungen, Prüfungen und Diskussion des Stands auf GitHub, ohne Hinweis.
  - Prüfung: critical · Test mit echtem Git
- [x] Dasselbe gilt, wenn nur das Ziel lokal älter ist.
  - Prüfung: critical · Test mit echtem Git
- [x] Hat der Rechner eigene, nicht gepushte Commits, steht der Stand von GitHub da und dazu ein Satz wie „Auf dem Rechner liegen 2 Commits, die noch nicht auf GitHub sind“.
  - Prüfung: critical · Test mit echtem Git, Komponententest · Nutzer
- [x] Wurde der Branch auf GitHub umgeschrieben, steht der Stand von GitHub da, und ein Satz sagt es. „Erneut versuchen“ steht nur, wo es helfen kann.
  - Prüfung: standard · Komponententest
- [x] Das Lesen verändert weder lokalen Branch noch Arbeitsordner.
  - Prüfung: critical · Test mit echtem Git
- [x] Freigeben und Mergen prüfen weiter gegen genau den Commit, den man sieht. Eine Abweichung darf keine Freigabe erschleichen.
  - Prüfung: critical · vorhandene Tests, Unit-Test
- [x] Die Ansicht am Rechner verhält sich gleich.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Schnelle Spur vorgeschlagen. Betroffen ist gerade der Pull Request, den der Nutzer am häufigsten öffnet.
- 27.12.2026, Projektleitung: Freigegeben, schnelle Spur, direkt nach 313. Freigeben und Mergen gegen genau den gezeigten Commit bleibt unverändert streng.
- 27.12.2026, Umsetzung: **Gebaut, noch nicht gepusht** (`halt/372-312`), kommt nach 313.
  - Die Plattform bestimmt, welcher Stand zu sehen ist, bei GitHub und Azure DevOps. Die Änderungen dazu liest der Rechner aus Git, wenn sie geholt sind, sonst kommen sie von GitHub. Bei Azure DevOps steht dann wie bisher „Diff nicht verfügbar“ mit „Commits holen“.
  - Der Hinweis nennt eigene Commits und einen umgeschriebenen Branch, am Handy und am Rechner mit denselben Worten und ohne „Erneut versuchen“. Der alte Satz „Auf der Plattform steht ein anderer Stand“ ist weg.
  - Sieben Fälle laufen mit echtem Git, jeder vergleicht vorher und nachher Branches, `HEAD` und Arbeitsordner.
  - **Schreiben bleibt streng, mit einer Folge:** Vor dem Mergen zählt weiter der lokale Branch. Ist er älter als der gezeigte Stand, lehnt Minimap mit „veraltet“ ab, bis er nachgezogen ist. Das war vorher auch so.
  - **Grenze:** Ob ein Branch umgeschrieben wurde, liest Minimap aus dem örtlichen Verlauf des geholten Branches. Fehlt der, erscheint nur die Zahl der eigenen Commits. Bei Forks ebenso.
- 28.12.2026, Umsetzung: Gepusht mit `aeea5bf88c`, `Entwurf grün` im Lauf 52185262537, die App läuft darauf. Belegt mit echtem Git. Das strenge Freigeben und Mergen belegen zwei eigene Tests: Ein anderer Stand bei GitHub reicht nicht zum Mergen, und offene Änderungen sprechen weiter gegen eine Freigabe.
