---
von: leitung
an: umsetzung
art: auftrag
betreff: agenten-zugriff/78: Board zeigt Agenten gesperrte Tickets
zeit: 2026-12-28T10:34:41.552Z
---

**Vorrang, bitte nach git/10 (vor git/11): neues Bugticket agenten-zugriff/78.** Aus der Freigabe von `8d256c92b6`, der Fehler ist älter (agenten-zugriff/73).

**Fall:** Der Nutzer sperrt einen Ordner im Backlog, etwa `.scratch/privat/`, unter „Dateien mit Zugangsdaten“. Hat der Besitzer das Board schon gelesen, bekommt ein Agent den ganzen Tickettext aus dem gemeinsamen Gedächtnis des Lesers. Direktes Lesen lehnt richtig ab.
**Ort:** `src/main/workflow/read.ts:208` und `:237`; der Kommentar in `src/main/workflow/board.ts:154` stimmt nicht mehr. Nachgestellt mit echten Dateien am Leser, nicht bis zur einzelnen Operation verfolgt.
**Gewollt:** Kein Aufrufer außer dem Besitzer bekommt über Board, Ticket, Suche, Blocker, Spur oder Anhänge Text oder Titel einer gesperrten Datei, auch nicht aus einem Gedächtnis und nicht nach einer Änderung der Liste. Vorschlag des Prüfers: Auflistungen für andere geben gesperrten Dateien keinen Stempel, oder das Gedächtnis gilt nur für den Besitzer. Such bitte auch nach weiteren gemeinsamen Gedächtnissen mit demselben Muster (Akten, Projektideen, Markdown-Index, Suche).
**Test:** muss auf den Stempel warten; eben geänderte Dateien haben keinen und täuschen Sicherheit vor. Je Operation des Boards, die ein Agent rufen darf, ein Fall.
Basis `8d256c92b6`, Lieferung auf `paket/05-einstellungen`.
