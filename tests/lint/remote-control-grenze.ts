// agenten-zugriff/61. Auch Typen und die vom Zusammenbau gelieferten Dienste gehören zur Grenze.
// Die beiden Ordner dürfen nur ihre eigenen Dateien und diese Ports aus dem Hauptprozess kennen.
import { posix } from 'node:path'
import ts from 'typescript'

const own = /^src\/main\/(?:adapters\/)?remote-control\//
const ports = new Set(
  ['remote-control', 'host-platform', 'logger', 'disposable'].map((name) => 'src/main/ports/' + name)
)

const exceptions = [
  // Vor der Anmeldung: HTTPS braucht für die Seite und /pair ein privates Zertifikat samt Schlüssel.
  {
    file: 'identity.ts',
    module: 'private-file',
    names: ['tightenPrivateFile', 'tightenPrivateFolder', 'writePrivateFile']
  },
  // /pair prüft den Code vor der Anmeldung anhand seines Hashes.
  { file: 'pairing.ts', module: 'node-hash', names: ['sha256OfText'] }
]

/** Die benannten Importe; nichts bei Vorgabe, `* as`, leerer Liste oder einer anderen Anweisung. */
function namedImports(node: ts.Node): readonly ts.ImportSpecifier[] | undefined {
  const clause = ts.isImportDeclaration(node) ? node.importClause : undefined
  if (!clause || clause.name || !clause.namedBindings || !ts.isNamedImports(clause.namedBindings)) return undefined
  const { elements } = clause.namedBindings
  return elements.length > 0 ? elements : undefined
}

function writeFailureType(node: ts.Node): boolean {
  if (!ts.isImportDeclaration(node) || !node.importClause?.isTypeOnly) return false
  const names = namedImports(node)
  return names?.length === 1 && names[0]?.getText() === 'WriteFailure'
}

/** Der Pfad ab dem Stamm, mit und ohne Endung, Abfrage und `index`. */
function targetOf(file: string, specifier: string): { path: string; target: string } {
  const path = specifier.startsWith('.')
    ? posix.join(posix.dirname(file), specifier)
    : posix.normalize(specifier.replace(/^@src\//, 'src/'))
  const target = path
    .replace(/^\//, '')
    .replace(/[?#].*$/, '')
    .replace(/\.[cm]?[jt]sx?$/, '')
    .replace(/\/index$/, '')
  return { path, target }
}

const outsideMain = (target: string) => target !== 'src/main' && !target.startsWith('src/main/')

function permitted(file: string, node: ts.Node, specifier: string): boolean {
  const { path, target } = targetOf(file, specifier)
  if (outsideMain(target) || own.test(path) || ports.has(target)) return true
  // Der Port meldet den Grund für ein fehlgeschlagenes Speichern, ohne den Dateipfad zu verraten.
  if (file === 'src/main/ports/remote-control.ts' && target === 'src/main/ports/write-failure') {
    return writeFailureType(node)
  }
  const allowed = exceptions.find(
    (rule) => file === 'src/main/adapters/remote-control/' + rule.file && target === 'src/main/adapters/' + rule.module
  )
  const names = allowed && namedImports(node)
  return !!names && names.every((one) => allowed.names.includes((one.propertyName ?? one.name).text))
}

const loads = ({ expression }: ts.CallExpression) =>
  expression.kind === ts.SyntaxKind.ImportKeyword || ['require', 'module.require'].includes(expression.getText())

function imported(node: ts.Node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
  if (ts.isExternalModuleReference(node)) return node.expression
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  return ts.isCallExpression(node) && loads(node) ? node.arguments[0] : undefined
}

// Eine Liste auch für die Teile von RemoteSources: Ein neuer Dienst unter dem Namen eines alten
// Feldes, in einer Unterstruktur oder über extends darf die Gegenprobe nicht bestehen.
const fields: Readonly<Record<string, readonly string[]>> = {
  RemoteSources: [
    'host?: RemoteControl | undefined',
    'devices?: RemoteDeviceStock | undefined',
    'certificate?: RemoteCertificateStock | undefined',
    "log: Pick<Logger,'info'|'warn'|'error'>",
    'gate: ShareGate',
    'launch?: ShareLaunch | undefined',
    'allowances?: LeftAllowances | undefined'
  ],
  // Nennt übrige Erlaubnisse ohne berechtigtes Gerät und nimmt sie zurück; geben kann darüber niemand etwas (remote-control/368).
  LeftAllowances: ['list(): RemoteLeft[]', 'takeBack(session: string): boolean'],
  // Nur Zeit: ob die App nach einem Update ihre Projekte wieder geöffnet hat, und eine Frist (remote-control/121).
  ShareLaunch: ['readonly opened?: Promise<unknown> | undefined', 'wait(ms:number): Promise<unknown>'],
  ShareGate: ['connect(stopped:AbortSignal):RemoteChat', 'prepare?(): Promise<unknown>', 'keepWatching():Disposable'],
  RemoteDeviceStock: [
    'extends PairedDevices',
    'list(): RemoteDevice[]',
    // Liest nur, ob ein Gerät fort ist: Dann verfallen seine wartenden Nachrichten (remote-control/157).
    'isGone(id:string):boolean',
    'notices(): readonly DeviceNotice[]',
    "unsaved(): RemoteUnsaved['reason'] | undefined",
    'save(): Promise<void> | undefined',
    'check():Promise<void>'
  ],
  RemoteCertificateStock: ['extends CertificateTrust', 'waiting():CertificateChange | undefined'],
  DeviceAdmin: [
    "setRights(input:v.InferInput<(typeof devicesSetRights)['input']>):Promise<OperationAnswer<typeof devicesSetRights>>",
    'revoke(device:string):Promise<OperationAnswer<typeof devicesRevoke>>',
    'revokeAll():Promise<OperationAnswer<typeof devicesRevokeAll>>',
    'acceptCertificate(fingerprint:string):Promise<OperationAnswer<typeof devicesAcceptCertificate>>'
  ],
  RemotePlace: ['pageRoot:string', 'folder:string', 'addresses:string[]', 'port:number', 'served:boolean'],
  RemoteParts: [
    'chat:RemoteChat',
    'devices:PairedDevices',
    'certificate:CertificateTrust',
    'log?:RemoteLog|undefined',
    'invites?:boolean|undefined'
  ],
  Icons: ['(size:number)=>Buffer'],
  RemoteLog: ["Pick<Logger,'info'|'warn'|'error'>"]
}
const parameters: Readonly<Record<string, string>> = {
  remoteShares: 'sources?: RemoteSources',
  serveRemote:
    '{chat, devices:paired, certificate, log, invites}:RemoteParts, icons:Icons, platform:PlatformId, place:Partial<RemotePlace>={}'
}
function compact(code: string) {
  return code.replace(/\s+/gu, '').replace(/[;,]$/, '')
}

export function remoteBoundary(sources: readonly { file: string; text: string }[]) {
  const errors: string[] = []
  const missing = new Set([...Object.keys(fields), ...Object.keys(parameters)])
  for (const { file, text } of sources) {
    if (!own.test(file) && file !== 'src/main/ports/remote-control.ts') continue
    if (posix.basename(file) === 'worktrees.ts') errors.push(file)
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
    function checkFields(node: ts.InterfaceDeclaration | ts.TypeAliasDeclaration) {
      const name = node.name.text
      if (!Object.hasOwn(fields, name)) return
      missing.delete(name)
      const allowed = fields[name]?.map(compact)
      const members = ts.isInterfaceDeclaration(node)
        ? [...(node.heritageClauses ?? []), ...node.members]
        : ts.isTypeLiteralNode(node.type)
          ? node.type.members
          : [node.type]
      for (const member of members)
        if (!allowed?.includes(compact(member.getText()))) errors.push(file + ' → ' + name + '.' + member.getText())
    }
    function checkImport(node: ts.Node) {
      const specifier = imported(node)
      if (specifier && (!ts.isStringLiteralLike(specifier) || !permitted(file, node, specifier.text)))
        errors.push(file + ' → ' + specifier.getText())
    }
    function checkParameters(node: ts.FunctionDeclaration) {
      const name = node.name?.text
      if (name === undefined || !Object.hasOwn(parameters, name)) return
      missing.delete(name)
      if (compact(node.parameters.map((p) => p.getText()).join(',')) !== compact(parameters[name] ?? ''))
        errors.push(file + ' → ' + name)
    }
    function visit(node: ts.Node) {
      checkImport(node)
      if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) checkFields(node)
      if (ts.isFunctionDeclaration(node)) checkParameters(node)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  return [...errors, ...Array.from(missing, (name) => 'Fehlende Deklaration: ' + name)]
}
