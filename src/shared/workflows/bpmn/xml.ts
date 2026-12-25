import { DOMParser } from '@xmldom/xmldom'

export const ns = {
  bpmn: 'http://www.omg.org/spec/BPMN/20100524/MODEL',
  bpmndi: 'http://www.omg.org/spec/BPMN/20100524/DI',
  dc: 'http://www.omg.org/spec/DD/20100524/DC',
  di: 'http://www.omg.org/spec/DD/20100524/DI',
  mm: 'urn:minimap:workflows:1'
}
export const tasks = new Map<string, string>([
  ['startEvent', 'start'],
  ['endEvent', 'end'],
  ['userTask', 'human'],
  ['serviceTask', 'service'],
  ['exclusiveGateway', 'exclusive'],
  ['parallelGateway', 'parallel'],
  ['subProcess', 'subprocess'],
  ['callActivity', 'call']
])
export interface BpmnMetadata {
  targetNamespace: string
  id?: string | undefined
  isExecutable?: string | undefined
}

// Ein Stück Markup, so abgegrenzt wie im Parser: Kommentar, CDATA oder Verarbeitungsanweisung, sonst ein
// offenes oder unbekanntes `<!` und `<?` (1), ein Endtag (2) oder der Anfang eines Elements (3).
const markup =
  /<(?:!--[^]*?-->|!\[CDATA\[[^]*?]]>|\?(?!>)[^]*?\?>|([!?])|\/([^][^ \t\r\n>]*)|([^\s/>"']*)(?:"[^"]*"|'[^']*'|[^"'>]+)*)/g

// Diese beiden Elemente liest der Parser im HTML-Namensraum auf eigene, quadratische Weise.
const htmlText = /^(?:script|textarea)$/i

const foreign = (name: string | undefined, names: number, depth: number, top: number) =>
  names > 256 || depth > 5000 || top > 1000 || htmlText.test(name ?? '')

/**
 * Lehnt in einem Durchgang ab, woran der Parser quadratisch hängt. `undefined`: kein wohlgeformtes XML.
 * `null`: vielleicht wohlgeformt, aber sicher kein Workflow, denn der kennt gut 20 Elementnamen, hat eine
 * Wurzel und kein `script`; tiefer als 5.000 Ebenen reicht dem Leser der Stapel nicht.
 */
function screen(text: string) {
  const open: string[] = []
  const names = new Set<string>()
  let top = 0
  for (const [tag, stray, end, name] of text.matchAll(markup)) {
    // Ein Endtag, das nicht zum offenen Element passt, übergeht der Parser still. Der Text davor und danach
    // bleibt dann getrennt, und ihn zusammenzufügen kostet ihn je Stelle die ganze Kinderliste.
    if (stray || (end && open.pop() !== end)) return undefined
    if (name) names.add(name)
    if (name && !tag.endsWith('/')) open.push(name)
    top += Number(!open.length)
    if (foreign(name, names.size, open.length, top)) return null
  }
  return true
}

/** Liest das XML; `undefined` und `null` wie bei `screen`. Schon die erste Warnung des Parsers bricht ab. */
export function parseDocument(text: string) {
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text) || text.includes('\0') || text.length > 1_000_000) return undefined
  const screened = screen(text)
  if (!screened) return screened
  const parser = new DOMParser({
    errorHandler: (message: string) => {
      throw new Error(message)
    }
  })
  try {
    // Auch leeres CDATA trennt Text, den der Parser dann teuer zusammenfügt. Es trägt nichts bei und entfällt.
    const joined = text.replace(markup, (tag) => (tag === '<![CDATA[]]>' ? '' : tag))
    return parser.parseFromString(joined, 'application/xml')
  } catch {
    return undefined
  }
}

function element(n: ChildNode): n is Element {
  return n.nodeType === 1
}
export function children(parent: Node) {
  return Array.from(parent.childNodes).filter(element)
}

// Jedes nicht abgebildete Element und Attribut sperrt den Import. Damit kann kein
// späterer Speichervorgang unbemerkt fremde Erweiterungen überschreiben.
export function createReader() {
  const used = new Set<Node>()
  let invalid = false
  function attr(e: Element, name: string) {
    const attribute = name.startsWith('mm:') ? e.getAttributeNodeNS(ns.mm, name.slice(3)) : e.getAttributeNode(name)
    if (!attribute) return undefined
    used.add(attribute)
    return attribute.value
  }
  function all(parent: Node, name: string, uri: string = ns.bpmn) {
    const found = children(parent).filter((e) => e.localName === name && e.namespaceURI === uri)
    for (const e of found) used.add(e)
    return found
  }
  function one(parent: Node, name: string, uri?: string) {
    const found = all(parent, name, uri)
    if (found.length > 1) invalid = true
    return found[0]
  }
  function value(e: Element) {
    for (const node of Array.from(e.childNodes)) {
      if (node.nodeType === 3 || node.nodeType === 4) used.add(node)
    }
    return e.textContent ?? ''
  }
  function covered(node: ChildNode): boolean {
    if (node.nodeType === 3 && !node.nodeValue?.trim()) return true
    if (node.nodeType === 7 && node.nodeName === 'xml' && node.parentNode?.nodeType === 9) return true
    if (!used.has(node)) return false
    if (!element(node)) return true
    return (
      Array.from(node.attributes).every((a) => a.namespaceURI === 'http://www.w3.org/2000/xmlns/' || used.has(a)) &&
      Array.from(node.childNodes).every(covered)
    )
  }
  function complete(document: Document) {
    return !invalid && Array.from(document.childNodes).every(covered)
  }
  return {
    attr,
    all,
    one,
    value,
    complete,
    accept: (e: Element) => used.add(e),
    reject: () => {
      invalid = true
    }
  }
}
export type Reader = ReturnType<typeof createReader>
