<script setup lang="ts">
/** Das offene Formular für einen neuen Chat. */
import { usePhone } from '../../composables/use-phone'
import NewSession from './NewSession.vue'

const { navigation, opened, starts } = usePhone()
const { route } = navigation
const { form, source } = opened
const { starting, named, problem } = starts
</script>

<template>
  <NewSession
    v-if="form !== undefined"
    :model-value="starts.written(form)"
    :source="source"
    :named="named"
    :idea="!!route.idea"
    :starting="starting"
    :problem="problem"
    @update:model-value="starts.write(form, $event)"
    @start="starts.start"
    @back="navigation.closeForm"
    @device="navigation.toSettings"
  />
</template>
