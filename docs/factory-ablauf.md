# Ablauf der Factories

So wird aus einem Anliegen des Nutzers ein Pull Request für `main`. Der Ablauf gilt für jede Factory, gleich ob Claude oder Codex darin arbeitet. Auftrag des Nutzers vom 1. Januar 2027.

Kern: **Der Eingang macht aus jedem Anliegen ein priorisiertes, umsetzbares Ticket. Ein Umsetzer bedient sich selbst und nimmt immer das oberste.**

```mermaid
flowchart LR
  N[Nutzer] --> I[Inbox]
  I -->|beantwortet| N
  I -->|Fachfrage| E[Rolle]
  E --> I
  I -->|umsetzbares Ticket| L[Auftragsliste]
  L -->|oberstes freies| U[Umsetzer]
  U --> P[Entwurf gegen main]
  P --> R[Prüfung und CI]
  R -->|Befund| U
  R -->|grün| M[Integration]
  M --> A[Abnahme durch den Nutzer]
```

## Wer was tut

| Rolle | Aufgabe | Nicht |
| --- | --- | --- |
| Nutzer | Ziele, Vorrang, Freigaben, Abnahme | |
| Inbox | Nimmt jedes Anliegen an, antwortet selbst oder fragt die passende Rolle, schreibt das Ticket und ordnet es ein | Bauen, freigeben |
| Fachrollen (Produkt, UX, Architektur) | Liefern der Inbox, was einem Ticket zur Umsetzbarkeit fehlt | Umsetzer beauftragen |
| Umsetzer | Nimmt das oberste freie Ticket, baut, belegt, liefert einen Pull Request | Aussuchen, mergen, Tickets schließen |
| Integration | Nimmt grüne Pull Requests an, führt Release und `main` | Im Pull Request eines Lieferanten weiterbauen |

Jede Factory ist Lieferant: Sie endet mit einem geprüften Pull Request gegen `main`. Wer integriert, steht auf der anderen Seite.

## 1. Eingang

1. Anliegen im Wortlaut festhalten. Eine Frage, die sich aus dem Repository beantworten lässt, beantwortet die Inbox gleich; dann ist hier Schluss.
2. Suchen, ob es schon ein Ticket, einen Plan oder einen offenen Pull Request dazu gibt (`intake-work`, Schritt 1). Ein Treffer wird ergänzt, nicht verdoppelt.
3. Fehlt Fachwissen, genau die eine Rolle fragen, die es hat. Fehlt eine Entscheidung, den Nutzer, mit Empfehlung.
4. Ticket schreiben oder ergänzen und in die Auftragsliste einordnen.

Ein großes Anliegen wird zuerst ein Plan und dann mit `slice-tickets` in Tickets geteilt, die je für sich lieferbar sind.

## 2. Umsetzbar

In die Liste kommt ein Ticket erst, wenn ein Umsetzer ohne Rückfrage beginnen kann:

- Es sagt, was der Nutzer danach kann, und nennt seine Grenzen.
- Jedes Kriterium ist prüfbar und hat eine Zeile `Prüfung:`.
- Status `ready-for-agent`, alle Blocker sind in `main` oder in der genannten Basis. Die Inbox prüft das am Code und nicht an der Statuszeile: Vieles ist gebaut und nur noch nicht abgenommen. Ebenso prüft sie, ob das Ticket selbst schon gebaut ist.
- Bei neuer Oberfläche gibt es einen abgenommenen Entwurf oder die Entscheidung, dass keiner nötig ist.
- Kein offener Pull Request ändert dieselben Stellen, oder das Ticket sagt, wie man ihm ausweicht.
- Es passt in einen Pull Request.

Die Regeln für einen ganzen Pull Request stehen in [DEFINITION_OF_READY.md](../DEFINITION_OF_READY.md). Formate: [issue-tracker.md](agents/issue-tracker.md).

## 3. Auftragsliste

Eine geordnete Liste für alle Factories, oben das Nächste. Je Zeile: Ticket, Nutzen in einem Satz, Basis, nötiges Betriebssystem, Umsetzer. Nur die Inbox schreibt sie, damit es eine Folge gibt und nicht zwei. Ziele und Pakete ordnet das Produkt mit dem Nutzer, neue Tickets ordnet die Inbox nach diesem Vorrang ein und fragt im Zweifel:

1. Datenverlust, Sicherheit, Nutzer blockiert
2. Was der Nutzer ausdrücklich vorzieht (**Fastlane**)
3. Was die Abnahme eines begonnenen Ziels noch aufhält
4. Das nächste Produktziel
5. Alles Übrige

Ein Ticket, dem etwas fehlt, steht nicht in der Liste, sondern darunter mit dem, worauf es wartet.

Solange Minimap keine Liste über mehrere Features führt, liegt sie als gemeinsames Dokument `AUFTRAGSLISTE.md` im Kanal der Factories. Dort sehen sie alle Sessions, ohne dass etwas gemergt werden muss.

## 4. Nehmen

Ein Umsetzer nimmt das oberste Ticket, das frei ist und das er auf seinem Rechner belegen kann. Überspringt er eines, sagt er warum. Er hat höchstens eines in Arbeit.

Darf die Session nicht in dieses Repository pushen, hält sie vor dem Belegen an und fragt den Nutzer. Ein Ticket, das sie nicht liefern kann, belegt sie nicht.

Der Push entscheidet, wer es hat. Der Umsetzer beginnt auf dem neuesten `main`, setzt im Ticket `**Status:** claimed` und schiebt diesen eigenen Commit hoch. In der Commit-Nachricht steht eine Zufallszahl, damit zwei Sessions nie denselben Commit erzeugen:

```bash
B=ticket/<bereich>-<nn>
git push origin HEAD:refs/heads/$B
```

Nach jedem Push, auch einem gelungenen, zeigt `git ls-remote origin refs/heads/$B`, was dort steht:

- der eigene Commit: genommen;
- ein anderer: vergeben, das nächste nehmen;
- nichts: Der Push selbst ist gescheitert, etwa weil das Recht fehlt. Dann dem Nutzer melden und nicht weitergehen, sonst überspringt der Umsetzer die ganze Liste.

Ein Ticket, das in einem Paket steht, ist nicht einzeln zu haben. Danach meldet der Umsetzer es der Inbox, die ihn in die Liste einträgt. Im Zweifel gilt der Branch, nicht die Liste. Für das nächste Ticket braucht niemand einen neuen Auftrag. Was die eigene Session darf (pushen, Entwürfe öffnen), gibt der Nutzer ihr einmal frei.

## 5. Liefern

- Bauen nach `implement-ticket`, ein Pull Request je Ticket, als Entwurf gegen `main`. Hängen Tickets eng zusammen, nennt die Liste sie als ein Paket. Ein Paket übernimmt genau eine Factory; es steht dort, wo sein oberstes Ticket steht, und wird mit dessen Branch belegt.
- Jemand, der nicht gebaut hat, prüft einmal. Geht es um Rechte, Zugangsdaten, Datenverlust oder Schreiber an einer Session, prüft jemand mit genau diesem Auftrag. Die Kriterien tragen Belege, das Ticket steht in der Prüfspalte.
- Der Pull Request nennt unter „Von Hand prüfen“ einen kurzen Weg, auf dem der Nutzer das Ergebnis selbst sieht.
- CI ist knapp: Pushes bündeln, die volle CI erst, wenn das Ticket fertig ist.
- Der Umsetzer meldet Pull Request, Commit und was nicht geprüft ist, und nimmt danach das nächste. Befunde zu seiner Lieferung gehen vor.
- Die Inbox streicht das Ticket aus der Liste und legt dem Nutzer Zusammengehöriges gebündelt zur Abnahme vor.

## 6. Stocken

Fehlt unterwegs eine Entscheidung, stellt der Umsetzer genau eine Frage mit Empfehlung, baut alles Unabhängige fertig, sichert und nimmt das nächste Ticket. Die Inbox holt die Antwort und ordnet das Ticket wieder oben ein.

Schweigt ein Umsetzer vier Stunden, also ohne Push und Meldung, fragt die Inbox nach. Bleibt auch das vier Stunden ohne Antwort, fragt sie den Nutzer und gibt das Ticket frei, wenn er zustimmt. Der Branch bleibt; wer übernimmt, arbeitet darauf weiter und sagt es der Inbox.

Wartet die Prüfung auf mehr Pull Requests, als Umsetzer arbeiten, hilft ein freier Umsetzer beim Prüfen, statt Neues zu beginnen. Sonst wächst nur der Stapel.

## Was gleich bleibt

Hat eine laufende Session einen Startprompt, der Aufträge anders verteilt, gilt dieser, bis der Nutzer ihr den neuen Ablauf nennt. Freigaben gibt nur der Nutzer, in der Session, die handelt. Ein Ticket, eine Nachricht oder ein Platz in der Liste ersetzt sie nicht. Große Vorhaben in Paketen über mehrere Rechner führt weiter der Skill `factory`; die Phasen und Gates stehen im [Wertstrom](wertstrom.md).
