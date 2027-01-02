// Bündelt ein Programm zu einer lesbaren Datei, die nur Node braucht, mit den Lizenzen der enthaltenen Pakete. Genutzt vom
// Projekt-Kit (scripts/project-kit/) und vom Skript der Akten (scripts/pr-record/).
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rolldown } from 'rolldown'

const toLf = (text) => text.replaceAll('\r\n', '\n')

/** Name und Ordner je Paket, aus dem ein Modul stammt, nach Namen sortiert. */
function packagesOf(modules) {
  const found = new Map()
  for (const id of modules) {
    const [folder, name] = /^.*\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(id) ?? []
    if (folder && name) found.set(name, folder)
  }
  return [...found].sort(([a], [b]) => (a < b ? -1 : 1))
}

/** Der Lizenztext eines Ordners; ohne ihn bricht der Bau ab, denn er gehört in jede Kopie. */
async function licenseIn(folder) {
  const file = (await readdir(folder)).find((name) => /^licen[sc]e(\.(md|txt))?$/i.test(name))
  if (!file) throw new Error(`Ohne Lizenztext: ${folder}`)
  return toLf(await readFile(join(folder, file), 'utf8')).trim()
}

const commented = (text) => text.split('\n').map((line) => `// ${line}`.trimEnd())

/** Minimaps Lizenz und die der gebündelten Pakete, als Kommentar. */
async function licenses(modules) {
  const parts = [{ title: 'Minimap', text: await licenseIn('.') }]
  for (const [name, folder] of packagesOf(modules)) {
    const { version } = JSON.parse(await readFile(join(folder, 'package.json'), 'utf8'))
    parts.push({ title: `${name} ${version}`, text: await licenseIn(folder) })
  }
  return parts.flatMap(({ title, text }) => ['//', `// Lizenz: ${title}`, '//', ...commented(text)]).join('\n')
}

/** `about` als Kopf, die Lizenzen und der Code von `input`, dazu die Module, aus denen er stammt (Pfade mit `/`). */
export async function readableBundle(input, about) {
  const bundle = await rolldown({
    input,
    platform: 'node',
    // Sonst steht vor jedem Modul sein Pfad: im Worktree ein anderer als in der CI, und er verriete den Baurechner.
    experimental: { attachDebugInfo: 'none' }
  })
  try {
    const { output } = await bundle.generate({ format: 'esm', codeSplitting: false, minify: false })
    const [chunk] = output
    const modules = Object.keys(chunk.modules).map((id) => id.replaceAll('\\', '/'))
    return { content: `${about}\n${await licenses(modules)}\n\n${chunk.code.trimEnd()}\n`, modules }
  } finally {
    await bundle.close()
  }
}

/** Was zu tun ist, wenn `file` nicht `code` enthält; sonst nichts. */
export async function outdated(file, code, command) {
  if ((await readFile(file, 'utf8').catch(() => undefined)) === code) return undefined
  return `${file} passt nicht mehr zum Quelltext. Neu bauen und mit committen: ${command}`
}

/** Schreibt `code` nach `file`. Mit `--pruefen` vergleicht es nur und endet bei einer Abweichung mit 1. */
export async function writeOrCheck(file, code, command) {
  if (!process.argv.includes('--pruefen')) return writeFile(file, code)
  const problem = await outdated(file, code, command)
  if (!problem) return console.log(`${file} ist aktuell.`)
  console.error(problem)
  process.exitCode = 1
}
