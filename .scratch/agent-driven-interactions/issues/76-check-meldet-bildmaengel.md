# 76: `check` meldet Mängel im Bild

**What to build:** `check` nennt, was im Bild schlecht aussehen wird, damit der Agent nicht erst nach dem Zeichnen und Ansehen davon erfährt.

**Type:** task

**Status:** needs-triage

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md), Abschnitt „Erprobung“.

## Abnahmekriterien

- [ ] Hinweise für gekürzten Text („…“), im Wort gebrochenen Text und eine Beschriftung, die eine fremde Linie verdeckt; jeder nennt Diagramm, Sicht und Teil.
- [ ] Ein Hinweis für einen Ablauf, der bei 800 Pixel Breite nicht mehr lesbar ist.
- [ ] Die Hinweise ändern den Exit-Code nicht.
- [ ] Keine Beschriftung liegt auf dem Rahmen oder dem Kopf einer Grenze, wenn eine andere Stelle frei ist.
