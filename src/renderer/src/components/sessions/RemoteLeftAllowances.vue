<script setup lang="ts">
/** Chats mit einer Erlaubnis, deren Gerät sie nicht mehr geben dürfte (remote-control/368), und das Zurücknehmen. */
import { computed } from 'vue'
import { remoteText } from '../../../../shared/i18n/remote'
import type { RemoteLeft } from '../../../../shared/remote/settings'
import { currentLanguage } from '../../composables/use-i18n'
defineProps<{ chats: readonly RemoteLeft[]; pending: boolean }>()
defineEmits<{ takeBack: [session: string] }>()
const t = computed(() => remoteText(currentLanguage()).left)
</script>
<template>
  <section :aria-label="t.title">
    <p>{{ t.title }}</p>
    <div v-for="chat in chats" :key="chat.session">
      <span><b>{{ chat.title }}</b><small>{{ chat.project }} · {{ chat.device || t.removed }}</small></span>
      <button
        type="button"
        class="button quiet"
        :aria-disabled="pending || undefined"
        :aria-label="t.takeBackFrom(chat.title)"
        @click="$emit('takeBack', chat.session)"
      >
        {{ t.takeBack }}
      </button>
    </div>
  </section>
</template>
<style scoped>
div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
span {
  min-width: 0;
}
:is(b, small) {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
