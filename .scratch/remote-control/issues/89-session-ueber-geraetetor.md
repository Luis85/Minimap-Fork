# 89: Vom Handy aus eine Session starten und führen

**What to build:** Der gekoppelte Client startet eine native Session, sendet Aufträge und beantwortet mit Zusatzrecht eine Rückfrage über die gemeinsamen Handler.

**Type:** task

**Blocked by:** 88, agenten-zugriff/60, agenten-zugriff/61, agenten-zugriff/62

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 3, 4, 5

**Anforderungen:** A3, A4

Rechte und Operationen gemäß E4. Auf den Stand von #369 aufsetzen, insbesondere Reservierung, Folgenummer, Geräteprotokoll und geschlossene Ablehnungsgründe. Kein direkter Zugriff auf die Sessiondienste hinter dem Tor.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] Ein Start erfordert das Startrecht für exakt das Zielprojekt. Bei fehlender Agentenfreigabe, nicht erlaubtem Profil oder falscher Quelle bleibt er gesperrt.
  - Prüfung: critical · Start mit fremdem Worktree und ein zweiter Versuch mit derselben Auftrags-ID erzeugen keine zusätzliche Session. · manual
- [ ] Zwei Geräte und Fenster teilen die Besitzerreservierung. Bei einem fremden Schreiber wird der Auftrag abgewiesen. Antworten, Terminaleingaben und Unterbrechen beachten die Matrix.
  - Prüfung: critical · Konkurrierende Eingaben führen weder zu zwei Schreibern noch zu einem still verlorenen Auftrag. · manual
- [ ] Widerruf verwirft vorgemerkte Arbeit. Verbindungsverlust allein lässt laufende Arbeit intakt. Das Geräteprotokoll nennt die Wirkung ohne Inhalt.
  - Prüfung: review · Nach Wiederverbindung stimmen Sessionstand und Auftragszahl. Das Protokoll enthält weder Prompt noch Antwort. · manual

## Comments

Bedienentwurf im [Clickdummy](../prototype/cli-server/README.md). Die Abnahme durch den Nutzer steht aus.
