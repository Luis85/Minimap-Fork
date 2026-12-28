<script setup lang="ts">
/** Unter wen ein Pull Request soll (remote-control/318). */
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import BottomSheet from '../frame/BottomSheet.vue'
import PullRow from './PullRow.vue'

defineProps<{ pull: RemotePull; choices: RemotePull[] }>()
defineEmits<{ close: []; choose: [id: string] }>()
const t = useRemoteText()
</script>

<template>
  <BottomSheet :title="t.pulls.order.under" :note="pull.title" @close="$emit('close')">
    <div class="px-1">
      <PullRow v-for="one in choices" :key="one.id" :pull="one" @click="$emit('choose', one.id)" />
    </div>
  </BottomSheet>
</template>
