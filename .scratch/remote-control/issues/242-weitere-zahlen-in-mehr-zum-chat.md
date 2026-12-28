---
stage: verify
---

# 242: „Mehr zum Chat“ zeigt, was die Session alles getan hat

**What to build:** Das Blatt „Mehr zum Chat“ nennt zusätzlich, wie viele Werkzeuge, Unteragenten und abgezweigte Sessions der Chat genutzt hat und welche Ereignisse er abonniert hat.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-046 · Verwandt: 221 (Angaben zur Session), 138 (abonnieren), 139 (sich selbst wecken), 211 (Agent zweigt ab), 238 (Verknüpfungen), 241 (Kontextknopf), 134 (Blatt nach dem Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Im modal selber möchte ich nur weitere metriken erfassen, tools used, subagents used, sessions spawned, events subscribed, etc.“

**Nutzen:** Der Nutzer sieht auf einen Blick, wie viel eine Session tut und was sie von selbst in Gang hält, ohne den Verlauf durchzugehen.

## Befund

**Belegt** (Code und die gespeicherten Chats dieses Rechners gelesen, nur gezählt):

| Zahl | Lage |
| --- | --- |
| Werkzeuge | Jeder Aufruf steht als Ereignis `tool` im Verlauf, mit Art (Befehl, Datei, Lesen, Sonstiges) und Ausgang. Beginn und Ende sind zwei Ereignisse mit derselben `actionId`; gezählt wird je `actionId` und Lauf. |
| Abgezweigte Sessions | Von Agenten begonnene Zweige sind am Eintrag markiert (`branch.agent`, `src/main/remote-control/agent-branches.ts`). |
| Abonnierte Ereignisse | Das Blatt hat dafür schon einen eigenen Bereich „Abonnierte Ereignisse“ (138); eine Zahl steht nicht bei den übrigen Angaben. |
| Unteragenten | In den gespeicherten Chats ist kein Aufruf als Unteragent erkennbar. |

**Vermutet:** Unteragenten von Claude müsste der Adapter erst eigens melden. Bis dahin steht dort „unbekannt“ und nicht 0.

## Abnahmekriterien

- [x] Ein Abschnitt „Aktivität“ nennt Werkzeugaufrufe gesamt und je Art, davon gescheitert oder abgelehnt, dazu Unteragenten, abgezweigte Sessions, Freigaben, Verdichtungen, aktive Abos und Weckungen.
  - Prüfung: standard · Unit-Test je Zahl
- [x] Jeder Werkzeugaufruf zählt einmal, auch solange er läuft und nach Neustart oder Fortsetzen.
  - Prüfung: critical · Unit-Test
- [x] Bei einem Zweig zählt der geerbte Verlauf nicht mit, wie bei „Aufträge“ (221).
  - Prüfung: critical · Unit-Test
- [x] Was der Anbieter nicht meldet, steht als „unbekannt“ da, nie als 0. Unteragenten zählen erst, wenn sie belegt sind.
  - Prüfung: critical · Unit-Test je Anbieter
- [x] Ein Tipp auf abgezweigte Sessions oder Abos führt dorthin. Sessions, die dieses Gerät nicht sehen darf, werden nicht geöffnet und nicht benannt.
  - Prüfung: critical · Unit-Test
- [x] Ans Handy gehen nur Zahlen und feste Arten, keine Befehle, Pfade oder Eingaben.
  - Prüfung: critical · Unit-Test
- [ ] Kontingent und Kontext bleiben oben und bei 390 × 844 px ohne Rollen sichtbar. Lage und Aussehen des Blatts bleiben, wie sie sind.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer
- [ ] Das Blatt öffnet bei einem langen Chat nicht spürbar langsamer als heute.
  - Prüfung: standard · Messung mit mehr als 700 Werkzeugaufrufen

## Comments

- 27.12.2026, Feedback: Annahmen: Der Nutzer ist mit dem Blatt zufrieden und möchte nur mehr Zahlen darin. „etc.“ habe ich mit Freigaben, Verdichtungen und Weckungen gefüllt, weil der Rechner sie schon kennt.
- 27.12.2026, Projektleitung: Angenommen mit 134. Unteragenten stehen bis dahin als „unbekannt“; sie zu melden wird ein eigenes Ticket, wenn 134 fertig ist.
- 27.12.2026, Umsetzung: Örtlich gebaut auf `halt/134`, noch nicht gepusht, die CI ist nicht gelaufen; Kriterien hake ich danach an. Der Abschnitt „Aktivität“ steht unten im Blatt, Kontingent und Kontext bleiben oben und sind bei 390 × 844 px ohne Rollen zu sehen (Chromium).
  - Jeder Aufruf zählt einmal je Lauf. Gezählt wird der eigene Verlauf, der geerbte eines Zweigs nicht. „Gescheitert oder abgelehnt“ ist eine gemeinsame Zahl.
  - Unteragenten stehen fest als „unbekannt“ da, kein Anbieter meldet sie als solche.
  - „Abgezweigte Chats“ zählt nur, was der Agent begann, auch archivierte. Der Tipp öffnet die Mindmap des Gesprächs, die nur zeigt, was dieses Gerät sehen darf. „Aktive Abos“ führt zu den Abos; das Wecken bei einer Datei oder täglich zählt dort nicht mit.
  - 4000 Ereignisse zählt der Rechner im Unit-Test in weniger als 200 ms. Das Öffnen des Blatts am Gerät habe ich nicht gemessen.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 6 belegt. Offen: 2: Test für Neustart und Fortsetzen. 3: geerbter Verlauf. 4: je Anbieter. 5: Tipp und Berechtigung. 8: Zeit beim Öffnen. 7: Nutzer.
- 28.12.2026, Umsetzung: Fehlende Tests ergänzt: Aufrufe zählen einmal, während sie laufen, nach Neustart und Fortsetzen (2), und am Zweig ohne den geerbten Verlauf (3), beides in `chat-doings.test.ts`. Der Tipp führt zu Abos und Mindmap; ein Chat, den dieses Gerät nicht sieht, erscheint dort nicht (5, `ChatSheet.test.ts`). „Unbekannt“ steht für Unteragenten fest da, unabhängig vom Anbieter (4). Offen: 8, Zeit am Gerät. Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 2,3,4,5. Der Rest braucht das iPhone oder VoiceOver.
