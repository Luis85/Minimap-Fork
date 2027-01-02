<script setup lang="ts">
import { computed } from 'vue'
import { agentSymbols, agentAccents, type InboxMark } from '../../../../shared/agent-inbox/view-memory'
import { avatarLabels } from '../../../../shared/i18n/agent-avatars'
import { currentLanguage } from '../../composables/use-i18n'
import { useInboxProfileMessages } from '../../composables/use-inbox-profile-messages'
const t = useInboxProfileMessages()
const mark = defineModel<InboxMark | null>({ required: true })
const selectedSymbol = computed({
  get: () => mark.value?.symbol ?? '',
  set: (symbol: InboxMark['symbol'] | '') => {
    mark.value = symbol ? { symbol, accent: mark.value?.accent ?? 'neutral' } : null
  }
})
</script>
<template>
  <div class="pair">
    <label class="field"
      ><span class="caption">{{ t.inboxProfile.symbol }}</span>
      <select v-model="selectedSymbol" name="agent-symbol">
        <option value="">{{ avatarLabels[currentLanguage()].initial }}</option>
        <option v-for="symbol in agentSymbols" :key="symbol" :value="symbol">{{ symbol }}</option>
      </select>
    </label>
    <label v-if="mark" class="field"
      ><span class="caption">{{ t.inboxProfile.color }}</span>
      <select v-model="mark.accent">
        <option v-for="key in agentAccents" :key="key" :value="key">{{ t.inboxProfile.accent[key] }}</option>
      </select>
    </label>
  </div>
</template>
