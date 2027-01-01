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
- Status `ready-for-agent`, alle Blocker sind in `main` oder in der genannten Basis.
- Bei neuer Oberfläche gibt es einen abgenommenen Entwurf oder die Entscheidung, dass keiner nötig ist.
- Kein offener Pull Request ändert dieselben Stellen, oder das Ticket sagt, wie man ihm ausweicht.
- Es passt in einen Pull Request.

Die Regeln für einen ganzen Pull Request stehen in [DEFINITION_OF_READY.md](../DEFINITION_OF_READY.md). Formate: [issue-tracker.md](agents/issue-tracker.md).

## 3. Auftragsliste

Eine geordnete Liste für alle Factories, oben das Nächste. Je Zeile: Ticket, Nutzen in einem Satz, Basis, nötiges Betriebssystem, Umsetzer. Nur die Inbox ordnet sie, nach dem Vorrang des Nutzers:

1. Datenverlust, Sicherheit, Nutzer blockiert
2. Was der Nutzer ausdrücklich vorzieht (**Fastlane**)
3. Was die Abnahme eines begonnenen Ziels noch aufhält
4. Das nächste Produktziel
5. Alles Übrige

Ein Ticket, dem etwas fehlt, steht nicht in der Liste, sondern darunter mit dem, worauf es wartet.

Solange Minimap keine Liste über mehrere Features führt, liegt sie als gemeinsames Dokument `AUFTRAGSLISTE.md` im Kanal der Factories. Dort sehen sie alle Sessions, ohne dass etwas gemergt werden muss.

## 4. Nehmen

Ein Umsetzer nimmt das oberste Ticket, das frei ist und das er auf seinem Rechner belegen kann. Überspringt er eines, sagt er warum. Er hat höchstens eines in Arbeit.

Der Push entscheidet, wer es hat. Der erste Commit setzt im Ticket `**Status:** claimed`; der Befehl scheitert, wenn es den Branch schon gibt:

```bash
B=ticket/<bereich>-<nn>
git push --force-with-lease=refs/heads/$B: origin HEAD:refs/heads/$B
```

Abgelehnt heißt: schon vergeben, das nächste nehmen. Für das nächste Ticket braucht niemand einen neuen Auftrag. Was die eigene Session darf (pushen, Entwürfe öffnen), gibt der Nutzer ihr einmal frei.

## 5. Liefern

- Bauen nach `implement-ticket`, ein Pull Request je Ticket, als Entwurf gegen `main`. Hängen Tickets eng zusammen, nennt die Liste sie als ein Paket.
- Jemand, der nicht gebaut hat, prüft einmal. Die Kriterien tragen Belege, das Ticket steht in der Prüfspalte.
- Der Umsetzer meldet Pull Request, Commit und was nicht geprüft ist, und nimmt danach das nächste. Befunde zu seiner Lieferung gehen vor.
- Die Inbox streicht das Ticket aus der Liste und sagt dem Nutzer, was er jetzt ansehen kann.

## 6. Stocken

Fehlt unterwegs eine Entscheidung, stellt der Umsetzer genau eine Frage mit Empfehlung, baut alles Unabhängige fertig, sichert und nimmt das nächste Ticket. Die Inbox holt die Antwort und ordnet das Ticket wieder oben ein.

Wartet die Prüfung auf mehr Pull Requests, als Umsetzer arbeiten, hilft ein freier Umsetzer beim Prüfen, statt Neues zu beginnen. Sonst wächst nur der Stapel.

## Was gleich bleibt

Freigaben gibt nur der Nutzer, in der Session, die handelt. Ein Ticket, eine Nachricht oder ein Platz in der Liste ersetzt sie nicht. Große Vorhaben in Paketen über mehrere Rechner führt weiter der Skill `factory`; die Phasen und Gates stehen im [Wertstrom](wertstrom.md).
