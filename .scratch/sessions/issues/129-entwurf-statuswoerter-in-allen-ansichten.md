# 129: Entwurf: Ein Statuswort je Lage, in allen Ansichten gleich

**What to build:** Ein klickbarer Entwurf zeigt für jeden Chat genau eines der Wörter „braucht dich“, „läuft“, „bereit“, „wartet“ und „unklar“ in Liste, Kachel, geöffnetem Chat und Zählern.

**Type:** prototype

**Status:** resolved

Plan: [Chats verständlich machen](../specs/ux-chats.md) · Maßnahme 1 · liefert an 116 und remote-control/346

Die Wörter hat der Nutzer am 28. Dezember 2026 festgelegt (Wortlaut in remote-control/346): „bereit“ ist grün und heißt fertig und ungelesen, „wartet“ ist grau und heißt fertig und gelesen. Der Entwurf wählt sie nicht neu. Er zeigt, ob sie überall tragen, und klärt die Lücken:

- Steht ein unklarer Chat unter „braucht dich“? Empfehlung im Ticket 346 und vom Architekten: ja, mit dem Wort „unklar“.
- Was zeigt eine Session im Terminal? Ihr Gelesen-Stand fehlt; sie stünde nach jedem Lauf sofort auf „wartet“.
- „Wartet“ steht heute auch an Limits, Läufen und Verbindungen. Wo führt das in die Irre?
- Was wird aus dem Knopf „Beendet“ in der Übersicht, wenn Chats nicht mehr enden?

## Abnahmekriterien

- [x] Ein Entwurf unter `prototype/chat-status/` zeigt alle fünf Lagen in Übersicht (Karten und Tabelle), Session-Baum, Kopf des Chats und Zählern, mit Beispieldaten und der Last von 30 Chats.
  - Prüfung: review · Bilder, breit und schmal, Deutsch und Englisch · manual
  - Beleg: screenshot · Karten, Tabelle, Baum, Kopf und Zähler mit 10 und 30 Chats bei 1280, 1030 und 700 px, Deutsch und Englisch · 40fe36a32f
- [x] Jede Farbe steht neben ihrem Wort. „Wartet“ und das Ende eines Terminals sind beide grau und trotzdem ohne Farbe zu unterscheiden. Kontrast mindestens 4,5 zu 1.
  - Prüfung: review · Messung und Bild in Graustufen · manual
  - Beleg: befehl · Kontrast im Entwurf gemessen: mindestens 7,5 zu 1; Bild in Graustufen angesehen · 40fe36a32f
- [x] Wird eine Antwort gelesen, wechselt „bereit“ zu „wartet“, ohne dass eine Zeile springt.
  - Prüfung: review · im Entwurf durchklicken · manual
  - Beleg: befehl · Playwright: nach dem Lesen stehen alle Karten am selben Platz · 40fe36a32f
- [x] Die vier offenen Fragen oben sind vom Nutzer beantwortet und stehen mit Datum unter Comments.
  - Prüfung: review · Nutzer · manual
  - Beleg: manuell · Der Nutzer hat alle vier Vorschläge am 1. Januar 2027 angenommen · 40fe36a32f
- [x] Eine Tabelle nennt je Ansicht Wort, Farbe, Zeichen und Platz in der Reihenfolge, in Deutsch und Englisch, auch fürs Handy.
  - Prüfung: review · Abgleich mit 116 und remote-control/346 · manual
  - Beleg: manuell · Tabelle „Ein Wort je Lage“ im README des Entwurfs · 40fe36a32f

## Comments

- 2027-01-01, UX Designer: Der Nutzer hat den Beginn freigegeben. Erster Entwurf: [chat-status](../prototype/chat-status/README.md), mit je einem Vorschlag zu den vier offenen Fragen. Seine Antworten stehen aus, darum ist noch kein Kriterium abgehakt. Helle Bilder entfallen, die App hat nur ein dunkles Design.
- 2027-01-01, Entscheidungen des Nutzers („ja, alle vier annehmen“): 1. „Unklar“ zählt unter „braucht dich“, am Chat steht „unklar“. 2. Im Terminal gilt dieselbe Regel wie im Chat; eine fremde Session ist nie „bereit“. 3. „Wartet“ heißt am Chat nur „fertig und gelesen“; Erlaubnis und Eingabe heißen „fragt nach …“. 4. Der Knopf „Beendet“ entfällt, gelesene Chats ohne Aktivität in sieben Tagen stehen als „n ältere“ zusammen.
- 2027-01-01, UX Designer: Nicht geprüft sind Vorleser, das Handy und die laufende App; das gehört zu den Bautickets.
