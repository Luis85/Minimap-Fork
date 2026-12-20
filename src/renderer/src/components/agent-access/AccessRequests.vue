<script setup lang="ts">
/**
 * Die offenen Anfragen im Stapel unten rechts (`OperationStack.vue`, agenten-zugriff/17): eine Karte zur Zeit, ihr
 * Kopf zählt die übrigen; nach „Erteilen“ oder „Ablehnen“ folgt die nächste.
 */
import { computed } from 'vue'
import { holderKey } from '../../../../shared/agent-api/caller'
import { useFollowers } from '../../composables/use-followers'
import { useAgentAccessStore } from '../../stores/agent-access'
import { useEnvironmentStore } from '../../stores/environment'
import AccessRequest from './AccessRequest.vue'

const store = useAgentAccessStore()
const environments = useEnvironmentStore()
useFollowers([{ follow: () => store.follow() }])

const first = computed(() => store.access.requests[0])
const folder = computed(() => environments.environment?.name ?? '')
</script>

<template>
  <AccessRequest
    v-if="first"
    :key="`${holderKey(first.holder)}@${first.since}`"
    :request="first"
    :folder="folder"
    :count="store.access.requests.length"
    @grant="(level, duration) => store.grant(first!.holder, level, duration)"
    @decline="store.decline(first!.holder)"
  />
</template>
