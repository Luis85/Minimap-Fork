/** Konformität des Ersatzes `memoryMarkdownSource`: dieselben Fälle wie der Node-Adapter. */
import { memoryFolder, memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { markdownSourceConformance } from '@tests/markdown-source/conformance'

markdownSourceConformance('Speicher', async (files) => {
  const tree = Object.fromEntries(Object.entries(files).map(([path, content]) => [`/welt/${path}`, content]))
  const source = memoryMarkdownSource(tree)
  return { source, at: (path) => memoryFolder(`/welt/${path}`), contents: async () => source.contents() }
})
