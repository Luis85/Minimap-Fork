---
stage: verify
---

# 318: Backlog: Pull Requests durch Ziehen ordnen und unterordnen

**What to build:** Langes Drücken hebt einen Pull Request samt Kindern an. Loslassen sortiert ihn, eine kurze Pause über einer anderen Zeile ordnet ihn dort unter.

**Type:** task

**Blocked by:** 317

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 281 (dieselbe Geste bei Chats), 224, 295 (Wischen), 317

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Ordnen geht mit einer Bewegung, die man vor dem Loslassen versteht.

## Befund

- Konzept K5. Die Geste im Clickdummy hat der Nutzer für gut befunden; sie ist die Vorlage, auch für 281.
- Das Ziehen der Chats gibt es schon (`use-row-drag.ts`), es kennt nur Stellen zwischen den Zeilen.

## Abnahmekriterien

- [ ] Die angehobene Karte behält ihren ganzen Inhalt und hängt dort am Finger, wo er sie gegriffen hat. Mitgezogene Kinder stehen als Zahl dabei.
  - Prüfung: standard · Komponententest, am iPhone · Nutzer
- [ ] Die Zeilen rutschen auseinander: Immer ist genau eine Lücke in der Höhe der Karte offen, und dorthin fällt sie. Der alte Platz schließt sich.
  - Prüfung: standard · Komponententest, am iPhone · Nutzer
- [ ] Sortieren geht an jeder Stelle, auch über der Mitte einer Zeile. Unterordnen braucht dort eine Pause von etwa einer halben Sekunde; dann hebt sich die Zeile hervor, und die Karte rückt ein.
  - Prüfung: critical · Komponententest mit gestellter Uhr, am iPhone · Nutzer
- [x] Die Lücke liegt auf der Ebene, auf der die Karte landet. Zwischen zwei Ebenen entscheidet, ob sie von oben oder unten kommt. Wechselt der übergeordnete Pull Request, steht „Unterordnen“ oder „Herauslösen“ an der Karte.
  - Prüfung: critical · Unit-Test
- [x] Das Ziel richtet sich nach den Plätzen beim Anheben. Bei ruhigem Finger springt die Lücke nicht.
  - Prüfung: critical · Unit-Test
- [x] Wer in „Letzte Aktivität“ eine Rangfolge legt, landet in „Meine Reihenfolge“; beim ersten Mal beginnt sie mit der Folge, die gerade zu sehen war. In gefilterten Listen geht kein Ziehen.
  - Prüfung: standard · Komponententest
- [ ] Jeder Schritt lässt sich direkt rückgängig machen. Unterordnen, Herauslösen und Nach-ganz-oben gehen auch ohne Ziehen über „⋯“.
  - Prüfung: standard · Komponententest, VoiceOver · manual
- [ ] Rollen, Antippen und die Wischgesten gehen wie bisher.
  - Prüfung: critical · vorhandene Tests, am iPhone · Nutzer
- [x] Die Geste gibt es im Code nur einmal, für Pull Requests und Chats.
  - Prüfung: critical · review
- [x] Anheben und Loslassen ohne Bewegung ändert nichts, auch nicht beim letzten Kind einer Gruppe.
  - Prüfung: critical · Unit- und Komponententest

## Comments

- 27.12.2026, Feedback: Bitte mit 281 abstimmen: Wer zuerst dran ist, baut die Geste, der andere nutzt sie.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3, zusammen mit 317. **Die Geste baut Etappe 1 mit 281** nach den Kriterien hier, ohne Wissen über Chats; hier wird sie nur verwendet.
- 27.12.2026, Projektleitung: Kriterium zum Loslassen ohne Bewegung ergänzt (Befund von Ausbau: In der Vorlage löste sich dabei das letzte Kind heraus).
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr. **Die Geste baut jetzt dieses Ticket,** ohne Wissen über Pull Requests; 281 nutzt sie später. Muster ist `prototype/chatbaum/index.html` auf #385, Abschnitt „Ziehen“, weil dort das Loslassen ohne Bewegung schon stimmt.
- 28.12.2026, Umsetzung: Gebaut. Bilder: `bilder/318-ziehen.png`, `bilder/318-menue.png` (mit Fingerereignissen im Browser aufgenommen, nicht am iPhone).
  - **Eine Geste:** `row-drag.ts` rechnet, `use-row-drag.ts` folgt dem Finger; Backlog und Chats nutzen dieselbe, die Chats ohne Unterordnen. Die alte Rechnung der Chats ist entfernt, ihre Tests sind unverändert grün.
  - **Rückgängig** rechnet der Rechner und nimmt genau den letzten Schritt je Projekt zurück. Hat inzwischen ein anderes Gerät etwas umgestellt, bleibt dessen Stand, und das Handy sagt es.
  - **Neu am Gerätetor:** `remote.arrange-pull`, nur für Geräte mit „Steuern“, kein MCP-Werkzeug. Am Server gesperrt.
  - **Für 281:** Wer unter ein Element gezogen wird, steht dort zuoberst, weil sich dort die Lücke öffnet.
- 28.12.2026, Umsetzung: `Entwurf grün` für `8d0fcb8532` (Lauf 52216187496), die App läuft darauf. Offen ist, was nur am iPhone zu prüfen ist: Karte am Finger, Lücke, die Pause vor dem Unterordnen, Rollen und Wischen, dazu VoiceOver.
