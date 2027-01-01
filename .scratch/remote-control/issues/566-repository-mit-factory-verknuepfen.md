# 566: Ein Repository mit einer Factory verknüpfen

**What to build:** Beim Repository steht, welche Factory dort liefert, und bei der Factory, in welches Repository. Verknüpfen und lösen geht von beiden Seiten.

**Type:** task

**Blocked by:** 565, delivery-system/40

**Status:** needs-triage

Verwandt: delivery-system/37 und 40 (Factory einrichten, Subfactory verbinden), 560 (Tickets am Handy)

## Anlass

Der Nutzer am 01.01.2027: „Wir müssen in Minimap Mobile auch möglich machen weitere Repos neben dem Hauptrepo dem jeweiligen Projekt in den Settings zufügen zu können. Ich brauche in den Settings einen Abschnitt für das Repository Management. Hier kann ich Haupt Repo und Nebenrepos und ihren Zweck hinterlegen und konfigurieren. Dadurch können wir auch ein repo an eine factory verknüpfen“

**Nutzen:** Eine Factory führt die Adresse nicht selbst. Wechselt das Repository, ändert man es an einer Stelle.

## Befund

Die Factory in Minimap gibt es noch nicht; delivery-system/37 und 40 liegen als Entwurf auf `delivery-system/s-work-backlog-factory` im Fork.

## Vorschlag

Eine Factory zeigt auf einen Eintrag aus der Liste in 565. In der ersten Fassung liefert eine Factory in genau ein Repository; mehrere Factories dürfen in dasselbe liefern.

## Abnahmekriterien

- [ ] Repository und Factory zeigen die Verknüpfung auf beiden Seiten und führen zueinander.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Factory speichert nur den Verweis auf den Eintrag, nicht Adresse oder Pfad.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Verknüpfen gibt der Factory kein Recht. Was sie dort darf, steht daneben und wird eigens freigegeben.
  - Prüfung: critical · Test am Hauptprozess, unabhängige Sicherheitsprüfung
- [ ] Ein Repository, in das eine Factory liefert, lässt sich erst nach einer Rückfrage entfernen. Sie nennt die Factory und was aus laufender Arbeit wird.
  - Prüfung: critical · Komponententest, Test am Hauptprozess
- [ ] Ist das Repository nicht erreichbar, sagt die Factory es, statt neue Arbeit zu nehmen.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Es geht mit einem Repository ohne GitHub.
  - Prüfung: critical · Test am Hauptprozess

## Nicht in diesem Schritt

Die Factory selbst, ihre Übergaben und ihre Rechte; das steht in `delivery-system`.

## Comments

- 01.01.2027, Product Manager: Aus 565 getrennt, weil es auf die Factory in Minimap wartet und 565 allein schon nützt.
