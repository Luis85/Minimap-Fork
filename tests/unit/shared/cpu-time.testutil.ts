/**
 * Die Rechenzeit dieses Threads für `work`, in Millisekunden. Anders als die Uhrzeit wächst sie kaum, wenn der Rechner
 * nebenher anderes tut; so darf ein Test eine enge Grenze prüfen.
 */
export function cpuTime(work: () => unknown): number {
  const start = process.threadCpuUsage()
  work()
  const { user, system } = process.threadCpuUsage(start)
  return (user + system) / 1000
}
