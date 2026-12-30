# 286: Bäume in der Übersicht auf- und zuklappen

**What to build:** Ein Gespräch mit Zweigen lässt sich in der Übersicht über sein Menü ganz zuklappen, sodass nur der oberste Chat dasteht, und wieder aufklappen.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-094 · Verwandt: 203 (Zweige in der Übersicht), 210, 281 (unterordnen), 285 (Menü der Zeile)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „in der session overview im kontextmenü möchte ich bäume auf/zuklappen können“

**Nutzen:** Die Übersicht bleibt kurz, auch wenn Gespräche viele Zweige haben. Mit 281 werden Bäume häufiger.

## Befund

- Zweige stehen immer offen unter ihrem Chat. Erst ab dem vierten klappt eine Zeile „n weitere Zweige“ den Rest auf und zu (`SessionGroup.vue`, `SHOWN_BRANCHES`). Ganz zuklappen geht nicht.
- Dieser Zustand lebt nur, solange die Liste offen ist (`unfolded`), und ist nach dem Neuladen weg.

## Abnahmekriterien

- [ ] Das Menü eines Gesprächs mit Zweigen bietet „Zuklappen“ oder „Aufklappen“, je nach Zustand. Ohne Zweige fehlt der Eintrag. Zum Klappen braucht es kein Recht zu steuern.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Zugeklappt steht nur der oberste Chat da, mit der Zahl der verborgenen. Ein Tipp auf ihn öffnet weiter genau diesen Chat.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Braucht ein verborgener Zweig den Nutzer, ist das am zugeklappten Gespräch zu sehen und führt mit einem Tipp dorthin. Auch die Zahl am Reiter bleibt gleich.
  - Prüfung: critical · Komponententest
- [ ] Der Zustand bleibt am Gerät gemerkt, auch nach Neuladen, in jeder Gruppierung und Sortierung. Neue Zweige klappen nichts von selbst auf.
  - Prüfung: standard · Komponententest
- [ ] Ist ein zugeklapptes Gespräch oder einer seiner Zweige gerade geöffnet (breite Ansicht), bleibt erkennbar, wo er liegt.
  - Prüfung: standard · Komponententest
- [ ] Beim Klappen bleibt die Zeile unter dem Finger stehen, und der Fokus bleibt am Menü. Mit „Bewegung reduzieren“ gibt es keinen Übergang.
  - Prüfung: standard · Test im Browser
- [ ] Aufgeklappt stehen alle Zweige da; die Zeile „n weitere Zweige“ ab dem vierten entfällt.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Annahme: Geklappt wird je Gespräch und je Gerät, wie bei den Filtern (215). „Alle zuklappen“ hat der Nutzer nicht genannt und gehört nicht dazu.
- 27.12.2026, Feedback: Vorschlag: vor 281, damit untergeordnete Chats gleich mitklappen.
- 27.12.2026, Projektleitung: Freigegeben, 285 und 286 zusammen, nach 279 und 280, vor 272 und 281. Die Annahmen gelten.
- 27.12.2026, Projektleitung: „n weitere Zweige“ ab dem vierten Zweig entfällt, sobald sich ganze Gespräche zuklappen lassen. Es gibt dann nur eine Art zu klappen, und jeder Zweig ist beim Ziehen (281) erreichbar. Gilt mit der Annahme des Clickdummys.
- 27.12.2026, Projektleitung: Das Backlog kommt zuerst: 317 baut das Zuklappen in der gemeinsamen Liste, dieses Ticket nutzt es. Etappe 1 pausiert auf Wunsch des Nutzers.
- 27.12.2026, Projektleitung: Vom Nutzer angenommen, nach dem Backlog-Konzept (K1, K3): Zuklappen über einen Pfeil links an der Zeile, „⋯“ behält den Eintrag. Zugeklappt steht „n darunter“ in der Zeile selbst, die dritte Zeile nennt, wie viele dich brauchen; ein Tipp führt weiter direkt dorthin. Dazu der Knopf „Alles zuklappen“ im Kopf, ein zweiter Tipp stellt den Stand davor wieder her. Es gilt vor abweichenden Kriterien oben; die Kriterien werden mit dem neuen Clickdummy angepasst.
