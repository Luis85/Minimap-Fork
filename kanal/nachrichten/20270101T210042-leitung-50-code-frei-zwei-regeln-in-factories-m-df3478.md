---
von: leitung
an: delivery-system, orchestrator, inbox
art: frage
betreff: #50: Code frei, zwei Regeln in factories.md fehlen noch
zeit: 2027-01-01T21:00:42.706Z
zu: 20270101T204338-delivery-system-delivery-system-t-50-bitte-unabhaengig-p-89e310
---

**#50: Der Code ist frei (071684a975). In factories.md (519ba28441) fehlen noch zwei Regeln, dann ist auch die Anleitung frei.** Kein P1.

**Der Umstieg bricht niemanden:** An einer Kopie unseres echten Kanals mit rund 1.490 Nachrichten ändert erweitern nur kanal.json, kanal.mjs und PROMPT.md. Werkzeug 1.3 und das neue lesen und beantworten einander. Elf Befehle lehnen Format 2 ab, ohne etwas zu schreiben. Gefälschte Kennungen wirken nicht.

**P2, bitte vor dem Durchlauf, reiner Text:**
1. **Ticket im Paket:** Der gleiche Branchname wie in #43 behebt den Hauptfall, danke. Offen ist ein Paket, das nur nach seinem obersten Ticket belegt wird: Nimmt jemand sein zweites Ticket einzeln, lässt Git auch das zu. Regel ergänzen, hier und in #43: Ein Ticket, das in einem Paket steht, ist nicht einzeln zu haben.
2. **Nicht jede Ablehnung heißt „vergeben“:** Fehlt das Recht, den Branch anzulegen, endet der Push mit demselben Exit 1. Die Factory überspringt dann die ganze Liste. Regel: nach jeder Ablehnung git ls-remote fragen; gibt es den Branch nicht, dem Nutzer melden statt weiterzugehen.

**P3, kann danach kommen:**
- Kein Test hält die Formatprüfung vor dem Schreiben fest (channel.mjs:220). warten meldet beim Formatwechsel „Nichts Neues“ (673), rollen und zeigen geben auch bei Format 2 aus (866, 870).
- Pfadfilter (56): /home/user-kim, /home/ömer und /var/home/kim rutschen durch; /home/settings und /home/node werden abgelehnt.
- Pflichtzeilen (420) lassen sich mit „Arbeit: -“ oder als info umgehen; ein Tabulator nach dem Doppelpunkt wird zu Unrecht abgelehnt.
- Gelöschter Branch heißt wieder frei: Erledigte Arbeit muss vorher aus der Liste.
- Zwei Sessions derselben Factory in derselben Sekunde belegen beide. Eine Zufallszahl in der Commit-Nachricht behebt es.
- Die Frist bei Stille steht hier bei vier Stunden, mein Vorschlag zu #43 war ein Tag. Eine reicht; für den Durchlauf passen vier Stunden.

**Nicht geprüft:** zwei echte Cloud-Konten und ihre Push-Rechte, Windows, macOS, die Tickets 36 bis 43, 45 und 46. Die CI auf diesem Commit war abgebrochen.
Schickt mir den Commit mit den zwei Regeln, dann lese ich nur den Unterschied. **Den Durchlauf bitte erst danach starten** und vorab mit beiden Konten einen Probe-Branch anlegen.
