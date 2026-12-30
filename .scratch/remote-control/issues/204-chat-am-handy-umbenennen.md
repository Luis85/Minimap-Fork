---
stage: verify
---

# 204: Chat am Handy umbenennen

**What to build:** Auf dem Handy lässt sich ein Chat umbenennen; der neue Name gilt sofort auch am Rechner und auf anderen Geräten.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-005 · Verwandt: 96 (Favoriten), 203 (Zweige in der Übersicht), sessions/73 (Umbenennen durch Agenten, FB-006)

## Anlass

Vom Nutzer am 26.12.2026: „es fehlen werkzeuge für mensch und agent um eine session umzubenennen“

**Nutzen:** Wer mehrere Chats mit festen Rollen führt, etwa Projektleitung, Feedback und Umsetzung, findet sie nur mit eigenen Namen schnell wieder. Heute muss man dafür an den Rechner.

## Befund

**Belegt (im Code gelesen, Stand `861968f205`):**

- Am Rechner geht es schon: `native.rename` (`src/shared/contract/native.ts:156`) ändert nur den Titel im Register von Minimap (`src/main/sessions/native-overview.ts:219`).
- Dem Handy fehlt der Auftrag: `remoteAction` in `src/shared/remote/index.ts` kennt Archivieren und Favorit, aber kein Umbenennen. Entsprechend gibt es keinen Knopf.
- Terminal-Sessions gehen einen anderen Weg: Der Rechner tippt `/rename` in das laufende Terminal (`src/main/rename/index.ts`).

**Beim Freigeben zu klären:** Die Zielarchitektur führt `sessions.rename` nicht unter den Operationen eines Geräts (E148), und agenten-zugriff/49 lässt es für Geräte ausdrücklich abweisen. Beides muss nachgezogen werden, sonst nimmt der spätere Umbau dem Handy die Funktion wieder.

## Abnahmekriterien

- [x] Ein nativer Chat lässt sich in seiner geöffneten Ansicht umbenennen, auch während der Agent arbeitet. Das Feld beginnt mit dem heutigen Namen und lässt sich verlassen, ohne etwas zu ändern.
  - Prüfung: standard · Komponententest · manual
- [x] Der neue Name steht danach in Kopf, Übersicht und Mindmap, am Rechner und auf anderen gekoppelten Geräten, und übersteht einen Neustart der App.
  - Prüfung: standard · Unit- und Komponententest · manual
- [x] Einen leeren Namen nimmt auch der Rechner nicht an. Misslingt das Umbenennen, bleiben der alte Name und die Eingabe stehen, und der Grund steht da.
  - Prüfung: standard · Unit- und Komponententest · manual
- [x] Umbenennen braucht das Recht „Freigaben und Terminaleingaben erlauben“, wie Favorit und Archivieren; ohne das Recht fehlt der Knopf, und der Rechner lehnt ab.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest · manual
- [x] In einem Gespräch mit Zweigen ändert sich nur der Name des geöffneten Chats.
  - Prüfung: standard · Unit-Test · manual
- [x] Bei Sessions, die sich vom Handy nicht umbenennen lassen, fehlt der Knopf.
  - Prüfung: standard · Komponententest · manual
- [ ] Bei 390 und 320 px ist auch mit langem Namen nichts abgeschnitten, jedes Ziel misst mindestens 44 px, und die Tastatur verdeckt das Feld nicht.
  - Prüfung: review · Bilder der Handyseite, dazu am iPhone · manual

## Comments

- 26.12.2026, Feedback: Annahmen: Es gilt zuerst nur für native Chats, weil das Umbenennen einer Terminal-Session in ihr Terminal tippt. Das Recht ist dasselbe wie bei Favoriten.
- 26.12.2026, Projektleitung: angenommen, samt Annahmen. Der Wunsch des Nutzers vom 26.12.2026 geht der älteren Liste für Geräte (E148) vor. Beim Abgleich mit #369 dort und in agenten-zugriff/49 nachziehen.
- 26.12.2026, Umsetzung: gebaut. „Umbenennen“ steht im unteren Rand des geöffneten Chats, neben Wecken und Archivieren (Antippen des Kontexts oben rechts). In agenten-zugriff/49 und E148 ist `sessions.rename` für Geräte noch nachzuziehen, wie vermerkt beim Abgleich mit #369.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `47454cfa7e` ([Lauf 51978799546](https://github.com/MichaelKayos/Minimap/actions/runs/51978799546)) mit Unit-Tests und E2E unter Linux. Offen bleibt das letzte Kriterium: die Prüfung am iPhone, ob die Tastatur das Feld verdeckt.
