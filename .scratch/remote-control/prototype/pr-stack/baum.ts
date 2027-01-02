/** Beispieldaten zum Remote-Control-Stack. Ein Elternverweis hält die Herkunft, base das veränderliche Git-Ziel. */
export interface Note {
  id: string
  title: string
  thought: string
  parent?: string
  base?: string
  branch?: string
  reply?: string
}

export function sample(): Note[] {
  return [
    {
      id: 'start',
      title: 'Minimap unterwegs',
      thought: 'Wie kann ich vom Handy aus ein ganzes Projekt steuern?',
      reply: 'Vom ersten Chat bis zum Pull Request soll alles auf dem Handy erreichbar sein.'
    },
    {
      id: '372',
      parent: 'start',
      base: '357',
      branch: 'feature/idee-bis-backlog',
      title: 'Remote Control',
      thought: 'Vom ersten Chat bis zum Backlog auf dem Handy.',
      reply: 'Wir starten mit einem Chat. Aus jeder Antwort kann ein neuer Zweig entstehen.'
    },
    {
      id: 'chat1',
      parent: '372',
      title: 'Was gehört aufs Handy?',
      thought: 'Chats zuerst. Das Backlog bleibt einen Tipp entfernt.',
      reply: 'Die Projektwahl gilt für alle Ansichten.'
    },
    {
      id: '384',
      parent: '372',
      base: '372',
      branch: 'feature/remote-control-cli',
      title: 'Server ohne Fenster',
      thought: 'Projekte im Terminal freigeben, am Handy arbeiten.',
      reply: 'Ein Kern pro Profil. Das Terminal zeigt genau die Projekte, die das Gerät sehen darf.'
    },
    {
      id: 'chat2',
      parent: '384',
      title: 'Geräte koppeln',
      thought: 'Die Kennung vor der Freigabe am Rechner prüfen.',
      reply: 'Was passiert, wenn ein Gerät später den Zugriff verliert?'
    },
    {
      id: '383',
      parent: '384',
      base: '384',
      branch: 'feature/watcher',
      title: 'Watcher',
      thought: 'Ein neues Ticket startet einen Chat mit dem passenden Agenten.',
      reply: 'Ein Ereignis wählt den Agenten und den Prompt. Der Rechner hört auch ohne verbundenes Handy zu.'
    },
    {
      id: 'chat3',
      parent: '383',
      title: 'Doppelte Ereignisse',
      thought: 'Auch bei zwei Meldungen nur eine Session starten.',
      reply: 'Der Watcher merkt sich, welches Ereignis er schon verarbeitet hat.'
    },
    {
      id: '387',
      parent: '383',
      base: '383',
      branch: 'feature/remote-backlog',
      title: 'Backlog',
      thought: 'Epics und Tickets auch ohne Git verwalten.',
      reply: 'Markdown und Frontmatter reichen vom ersten Ticket bis zum lokalen PR.'
    },
    {
      id: '385',
      parent: '387',
      base: '387',
      branch: 'feature/remote-pr-stack',
      title: 'PR-Stack im Chat',
      thought: 'Jeder PR zeigt, aus welchem Gedanken er entstand.',
      reply: 'Der Weg zum ersten Chat bleibt erhalten, auch wenn sich die Git-Basis ändert.'
    },
    {
      id: 'chat4',
      parent: '385',
      title: 'Querverweise',
      thought: 'Verwandte Gedanken verbinden, ohne sie zu kopieren.',
      reply: 'Jeder Zettel hat einen festen Platz. Links öffnen den anderen Gedanken.'
    },
    {
      id: '388',
      parent: '385',
      base: '385',
      branch: 'feature/inbox-git',
      title: 'Inbox über Git',
      thought: 'Nur ausdrücklich geteilte Nachrichten veröffentlichen.',
      reply: 'Die übrigen Nachrichten bleiben auf dem Rechner.'
    },
    {
      id: '386',
      parent: '388',
      base: '388',
      branch: 'feature/remote-sitemap',
      title: 'Sitemap & User-Flows',
      thought: 'Alle Wege vom Einstieg bis zum Ergebnis zusammenführen.',
      reply: 'Jeder Ablauf gehört zu einem konkreten Anwendungsfall.'
    }
  ]
}

export function tree(notes: Note[]) {
  const byId = new Map(notes.map((n) => [n.id, n]))
  const children = (id: string) => notes.filter((n) => n.parent === id)
  function path(id: string) {
    const chain: Note[] = []
    let node = byId.get(id)
    while (node && !chain.includes(node)) {
      chain.unshift(node)
      node = node.parent ? byId.get(node.parent) : undefined
    }
    return chain
  }
  return { byId, children, path }
}

export const width = 246,
  height = 126
/** Der erste Folge-PR bleibt auf der senkrechten Linie. Seitenzweige erhalten links und rechts eigene Spalten. */
export function layout(notes: Note[]) {
  const { children } = tree(notes)
  type Place = { note: Note; x: number; y: number }
  function place(note: Note, depth: number): Place[] {
    const here = { note, x: 0, y: depth * (height + 54) }
    const kids = children(note.id)
    const main = kids.find((n) => n.branch) ?? kids[0]
    if (!main) return [here]
    const below = place(main, depth + 1)
    let side = depth % 2 ? 1 : -1
    for (const kid of kids) {
      if (kid === main) continue
      const group = place(kid, depth + 1)
      let gap = 1
      for (const row of group) {
        for (const other of below) {
          if (row.y === other.y) gap = Math.max(gap, side * (other.x - row.x) + 1)
        }
      }
      for (const point of group) point.x += side * gap
      below.push(...group)
      side *= -1
    }
    return [here, ...below]
  }
  const points = place(notes[0]!, 0)
  const min = Math.min(...points.map((p) => p.x))
  for (const point of points) point.x = (point.x - min) * (width + 36)
  const boxes = new Map(points.map((p) => [p.note.id, p]))
  return { boxes, w: Math.max(...points.map((p) => p.x)) + width, h: Math.max(...points.map((p) => p.y)) + height }
}
