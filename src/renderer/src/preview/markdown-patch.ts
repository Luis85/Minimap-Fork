/** Ausschließlich HTML aus dem abgeschotteten Markdown-Renderer. Verglichen
 * wird die Ausgabe des Workers, nicht der durch Faltung oder Bilder veränderte DOM. */
function parse(html: string) {
  const template = document.createElement('template')
  template.innerHTML = html
  return [...template.content.childNodes]
}

function sameBlock(previous: ChildNode, current: ChildNode): boolean {
  if (previous.isEqualNode(current)) return true
  if (!(previous instanceof HTMLElement && current instanceof HTMLElement)) return false
  if (!previous.hasAttribute('data-source-block') || !current.hasAttribute('data-source-block')) return false
  const id = current.dataset['sourceBlock']!
  current.dataset['sourceBlock'] = previous.dataset['sourceBlock']!
  const equal = previous.isEqualNode(current)
  current.dataset['sourceBlock'] = id
  return equal
}

function keepNumber(node: ChildNode, after: ChildNode) {
  if (node instanceof HTMLElement && after instanceof HTMLElement && after.hasAttribute('data-source-block')) {
    const id = after.dataset['sourceBlock']!
    if (node.dataset['sourceBlock'] !== id) node.dataset['sourceBlock'] = id
  }
}

/** Einfügungen und Löschungen lassen Anfang und Ende stehen, einschließlich
 * Auswahl, geladener Medien und offenem Eigenschaftenkopf. */
export function patchMarkdown(root: HTMLElement, previous: string, current: string) {
  const before = parse(previous)
  const after = parse(current)
  const shown = [...root.childNodes]
  if (shown.length !== before.length) {
    root.replaceChildren(...after)
    return
  }
  let start = 0
  while (start < before.length && start < after.length && sameBlock(before[start]!, after[start]!)) {
    keepNumber(shown[start]!, after[start]!)
    start++
  }
  let end = before.length
  let limit = after.length
  while (end > start && limit > start && sameBlock(before[end - 1]!, after[limit - 1]!)) {
    keepNumber(shown[--end]!, after[--limit]!)
  }
  const boundary = shown[end] ?? null
  for (let index = start; index < end; index++) shown[index]!.remove()
  for (let index = start; index < limit; index++) {
    const node = after[index]!
    const original = shown[index]
    if (node instanceof HTMLDetailsElement && original instanceof HTMLDetailsElement) node.open = original.open
    root.insertBefore(node, boundary)
  }
}
