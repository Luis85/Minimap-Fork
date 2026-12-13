---
id: seitenleiste-links-evidence
type: evidence-register
title: "Evidence register: Linke Seitenleiste grundsätzlich neu gestalten"
status: current
iteration: ITER-01
---

# Evidence register: Linke Seitenleiste grundsätzlich neu gestalten

### E-001
- title: SidePanel.vue mit vier Reitern auf dem Feature-Branch
- source_url: repo:src/renderer/src/components/frame/SidePanel.vue@b7a743e1b
- source_type: source-code
- publisher: Minimap
- published: unknown
- retrieved: 2026-12-13
- evidence_class: verified-fact
- origin_key: repo:src/renderer/src/components/frame/SidePanel.vue@b7a743e1b
- duplicate_of: none
- confidence: high
- status: current
- iteration: ITER-01
- observed: "const TABS: readonly SidebarTab[] = ['sessions', 'explorer', 'worktrees', 'studio']" — Reiter-Umschalter (role=tablist) über die volle Breite, Inhalt je Reiter darunter; Work enthält SidebarViews über dem SessionTree; Dateien den FileExplorer; Worktrees die WorktreeList; Studio das StudioPanel; Breite per SidebarResizer, im schmalen Fenster Schublade.
- interpretation: Die linke Seitenleiste bündelt heute vier unabhängige Inhalte hinter Reitern; nur einer ist gleichzeitig sichtbar.
- limitations: Stand des Feature-Branches, nicht von main; zeigt Aufbau, nicht Nutzung.

### E-002
- title: SidebarViews.vue mit Navigationszeilen über dem Session-Baum
- source_url: repo:src/renderer/src/components/frame/SidebarViews.vue@b7a743e1b
- source_type: source-code
- publisher: Minimap
- published: unknown
- retrieved: 2026-12-13
- evidence_class: verified-fact
- origin_key: repo:src/renderer/src/components/frame/SidebarViews.vue@b7a743e1b
- duplicate_of: none
- confidence: high
- status: current
- iteration: ITER-01
- observed: Im Reiter Work stehen über dem Session-Baum die Zeilen Arbeitsbereich (Zahl der Felder, Plus öffnet Workspace-Umschalter), Alle Sessions (Zahl, Plus = Neue Session mit Optionen), Features (Zahl oder „braucht dich“, Plus = Neues Feature), Workflows (laufende Läufe, Plus = Neuer Workflow) und Inbox (Zahl, daneben „Alle zuklappen“ des Baums); aria-current markiert die Seite des Hauptbereichs.
- interpretation: Seitenwechsel des Hauptbereichs (Navigation) und ein Objektbaum (Inhalt) teilen sich einen Reiter.
- limitations: Stand des Feature-Branches; Reihenfolge und Beschriftungen aus dem Code, nicht aus der laufenden App.

### E-003
- title: SidePanel.vue auf main mit drei Reitern
- source_url: repo:src/renderer/src/components/frame/SidePanel.vue@abb81a62a
- source_type: source-code
- publisher: Minimap
- published: unknown
- retrieved: 2026-12-13
- evidence_class: verified-fact
- origin_key: repo:src/renderer/src/components/frame/SidePanel.vue@abb81a62a
- duplicate_of: none
- confidence: high
- status: current
- iteration: ITER-01
- observed: "const TABS: readonly SidebarTab[] = ['sessions', 'explorer', 'worktrees']"; SidebarViews.vue auf main nutzt Arbeitsbereich, Alle Sessions, Features, Inbox, aber keine Workflows-Zeile.
- interpretation: Reiter Studio und Zeile Workflows kamen erst mit dem Feature-Branch dazu; die Zahl der Einträge wächst mit jedem Feature.
- limitations: Kein Release-Tag im Repository; „auf main“ heißt implemented-unreleased.

### E-004
- title: Aussage des Produktverantwortlichen zu den Problemen der Seitenleiste
- source_url: doc:.scratch/app-rahmen/research/seitenleiste-links/iterations/ITER-01/intake.md
- source_type: internal-doc
- publisher: Produktverantwortlicher Minimap
- published: 2026-12-13
- retrieved: 2026-12-13
- evidence_class: hypothesis
- origin_key: doc:.scratch/app-rahmen/research/seitenleiste-links/iterations/ITER-01/intake.md
- duplicate_of: none
- confidence: low
- status: current
- iteration: ITER-01
- observed: "Navigation und Inhalt vermischt; Zu viele Reiter; Skaliert nicht" — Belege: "Nur meine Erfahrung (keine Notizen oder Tickets)"
- interpretation: Stakeholder-Aussage: schärft die Fragestellung, ist aber kein Nutzerbeleg für das Problem.
- limitations: Eine Person, eigene Erfahrung, keine Messung; kein Nutzerbeleg.

### E-005
- title: Seitenleisten-Store merkt Reiter je Ordner, Breite und Einklappen
- source_url: repo:src/renderer/src/stores/sidebar.ts@b7a743e1b
- source_type: source-code
- publisher: Minimap
- published: unknown
- retrieved: 2026-12-13
- evidence_class: verified-fact
- origin_key: repo:src/renderer/src/stores/sidebar.ts@b7a743e1b
- duplicate_of: none
- confidence: high
- status: current
- iteration: ITER-01
- observed: "Der gewählte Reiter je Ordner; was der Nutzer nicht gewählt hat, ist der Explorer." Breite gemerkt in den Einstellungen (sidebarWidth), eingeklappt (sidebarCollapsed); im Studio klappt die linke Leiste unter 1440 px ein; rechte Leiste (rightSidebarWidth) teilt sich die Fensterbreite.
- interpretation: Zustand der Seitenleiste ist je Umgebung gespeichert; ein Redesign muss Migration dieser Einstellungen bedenken.
- limitations: Nur Store-Ebene.
