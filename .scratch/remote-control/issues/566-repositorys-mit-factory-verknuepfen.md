# 566: Repositorys mit einer Factory verknüpfen

**What to build:** Eine Factory kennt mehrere Repositorys des Projekts, jedes mit seiner Rolle und seinem Recht. Beim Repository steht umgekehrt, welche Factories es benutzen.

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

Eine Factory zeigt auf Einträge aus der Liste in 565. Je Eintrag stehen Rolle (arbeiten, liefern, abstimmen, nur lesen) und Recht, anfangs nur lesen. Beispiel aus unserem Betrieb: im Fork arbeiten, über den Branch `koordination` abstimmen, ins Hauptprojekt liefern.

## Abnahmekriterien

- [ ] Eine Factory hat ein oder mehrere Repositorys, jedes mit Rolle und Recht. Repository und Factory zeigen das auf beiden Seiten und führen zueinander.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Factory speichert nur Verweise auf die Einträge, nicht Adressen oder Pfade.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Verknüpfen gibt nur Leserecht. Schreiben, Pushen und Mergen gibt ein Mensch je Repository eigens frei; die Rolle allein ersetzt das nicht. Ein Recht in einem Repository gilt nie in einem anderen.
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
- 01.01.2027, Product Manager: Umgestellt auf mehrere Repositorys je Factory. Der Nutzer laut Orchestrator: „eine factory muss aber mehrere repos kennen, ansonsten können wir unser aktuelles minimap szenario nicht nachbauen und ausführen.“
- 02.01.2027, Product Manager: Vorschlag des Solution Architekten, noch nicht beschlossen: Die Factory hält je Repository nur dessen ID aus 565 und die Rolle. Welche Factories ein Repository benutzen, wird daraus abgeleitet und nicht doppelt gespeichert.
