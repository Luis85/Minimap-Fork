---
stage: build
---

# 74: Ticketbilder liest ein Dienst der Umgebung als Bytes

**What to build:** Das Bild, das ein Ticket verlinkt, liefert ein Dienst der Umgebung als Bytes mit Medientyp; die Adresse `minimap-image://` je Seite baut nur noch die Route des Fensters daraus.

**Type:** task

**Blocked by:** agenten-zugriff/54

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 107

**Anforderungen:** A2, A4

Erhebung: [Board und Workflows](../../architecture/research/einordnung/a-board-workflows.md), „Tiefe Bindung an ein Fenster“ (4). Heute antwortet `workflow.ticketImage` mit einer Adresse, die nur in der rufenden Seite gilt (`src/main/page/image-resources.ts`); die Operation in 71 braucht Bytes.

## Abnahmekriterien

- [ ] Ein Dienst liefert zu Ticket und `src` die Bytes des Bildes und seinen Medientyp oder einen der Gründe von heute (`missing`, `refused`, `tooLarge`). Er kennt weder Seite noch Fenster. Gilt die Fassung eines Tickets aus einem Worktree, liest er das Bild dort.
  - Prüfung: standard · Unit-Test je Grund und mit einer Fassung aus einem Worktree, gegen ein Projekt unter `fixtures/` · manual
- [ ] Ein `src`, das aus dem Ordner des Tickets herausführt, wird mit `refused` abgewiesen, auch über eine Verknüpfung im Dateisystem.
  - Prüfung: critical · Test mit `..` und mit einer Verknüpfung nach außen · manual
- [ ] Die Route `workflow.ticketImage` ruft diesen Dienst und stellt daraus wie heute die Adresse für ihre Seite aus; `workflow.releaseTicketImage` gibt sie frei. Die Details eines Tickets zeigen Bilder unverändert.
  - Prüfung: standard · Bestehende Tests der Route und der Ticketdetails laufen; Test: Die Route liest keine Datei mehr selbst · manual
- [ ] Der Dienst entsteht über den Auflöser aus agenten-zugriff/54 und läuft ohne Fenster.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster · manual

## Comments

- 2026-12-26, beim Bau, zwei Festlegungen:
  - **„Ordner des Tickets“ ist der Ordner, in dem seine Fassung gilt** (die Umgebung oder der Worktree), nicht `issues/`. So gilt es heute im Fenster, und Ticket 62 zeigt ein Bild aus `../prototype/`. Enger gezogen verschwänden solche Bilder.
  - **Ein Grund ändert sich:** Führt ein Verweis im Pfad nach draußen oder ins Leere, lautet er jetzt immer `refused`; bisher war es hinter einem Ordner-Verweis `missing`. Das Kriterium verlangt es, und der Grund verrät nicht mehr, ob es draußen etwas gibt. Im Fenster steht dort entsprechend der andere Satz; ein Bild war dort nie zu sehen.
