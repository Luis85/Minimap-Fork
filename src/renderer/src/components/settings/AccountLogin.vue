<script setup lang="ts">
/**
 * An- oder Abmelden unter einer Zeile der Kontenliste (mehrere-konten/07, Q17, D14): Bietet die CLI neben dem Abo die
 * Console an, wählt der Nutzer zuerst; dann läuft ihr Befehl im Terminal. Endet er ohne Fehler, schließt sich der Teil
 * von selbst, und die Zeile zeigt den neuen Zustand. Sonst bleibt das Terminal mit dem Grund stehen.
 */
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import type { AccountView } from '../../../../shared/accounts/account'
import type { LoginAction, LoginMethod } from '../../../../shared/accounts/login'
import { useMessages } from '../../composables/use-i18n'
import { loginProblem } from '../../settings/accounts'
import type { LoginOutcome } from '../../stores/accounts'
import LoginTerminal from '../terminal/LoginTerminal.vue'

const props = defineProps<{ account: AccountView; action: LoginAction; methods: readonly LoginMethod[] }>()
const emit = defineEmits<{ close: [] }>()
const t = useMessages()
const words = computed(() => t.value.accounts)
const method = ref<LoginMethod | undefined>(props.methods.length > 1 ? undefined : props.methods[0])
const choosing = computed(() => props.action === 'sign-in' && props.methods.length > 1 && !method.value)
const outcome = ref<LoginOutcome>()
const problem = computed(
  () => outcome.value && loginProblem(words.value, props.account.name, props.action, outcome.value)
)
/** Startete kein Befehl, gibt es kein Terminal zu zeigen. */
const refused = computed(() => !!outcome.value && 'reason' in outcome.value)
const close = useTemplateRef<HTMLButtonElement>('close')

onMounted(() => choosing.value && close.value?.focus())

async function ended(result: LoginOutcome): Promise<void> {
  if ('done' in result && result.done) return emit('close')
  outcome.value = result
  await nextTick()
  close.value?.focus()
}
</script>

<template>
  <div class="account-login">
    <LoginTerminal
      v-if="!choosing && !refused"
      :account="account.id"
      :action="action"
      :method="method"
      @ended="ended"
    />
    <div class="settings-confirm" @keydown.escape.stop="emit('close')">
      <span v-if="problem" role="alert">{{ problem }}</span>
      <span v-else-if="choosing">{{ words.methodQuestion }}</span>
      <span v-else></span>
      <button ref="close" class="button quiet" type="button" @click="emit('close')">
        {{ problem ? words.close : t.sessionDialogs.cancel }}
      </button>
      <template v-if="choosing">
        <button v-for="offered in methods" :key="offered" class="button" type="button" @click="method = offered">
          {{ words.methods[offered] }}
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.account-login {
  grid-column: 1 / -1;
  min-width: 0;
}
</style>
