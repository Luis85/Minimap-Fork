<script setup lang="ts">
// Der Ort „Inbox“ des Clickdummys: die echte InboxView mit gewähltem Chat. Der Ordner gehört zur Erweiterung Inbox und
// geht mit ihr (scripts/quality/plugin-removal.json); Composer.vue und zustaende.ts laden ihn nur, wenn er da ist.
import InboxView from '@src/renderer/src/components/agent-inbox/InboxView.vue'
import { useFollowers } from '@src/renderer/src/composables/use-followers'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { useInboxDelivery } from '@src/renderer/src/stores/inbox-delivery'

// In der App lässt EnvironmentView die Inbox folgen (use-environment-followers.ts); hier tut es dieser Ort.
const delivery = useInboxDelivery()
useFollowers([useInboxStore(), { follow: () => delivery.follow() }])
</script>

<template>
  <InboxView />
</template>
