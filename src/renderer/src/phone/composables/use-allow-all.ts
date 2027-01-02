/** „Alles erlauben“ am Eingabefeld fragt nach wie an einer Anfrage; ausschalten geht sofort. */
import { ref } from 'vue'

export function useAllowAll(send: (on: boolean) => Promise<boolean>) {
  const confirming = ref(false)
  function choose(on: boolean): void {
    confirming.value = on
    if (!on) void send(false)
  }
  async function allow(): Promise<void> {
    await send(true)
    confirming.value = false
  }
  return { confirming, choose, allow }
}
