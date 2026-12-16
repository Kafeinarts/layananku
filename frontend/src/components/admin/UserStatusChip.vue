<template>
  <v-chip
    :color="status?.color || 'grey'"
    variant="tonal"
    size="small"
    :prepend-icon="status?.icon || 'mdi-help-circle-outline'"
    :title="`Status: ${status?.label || 'Tidak diketahui'}`"
  >
    {{ status?.label || 'Tidak Diketahui' }}
  </v-chip>
</template>

<script>
export default {
  name: 'UserStatusChip',
  props: {
    status: { type: Object, default: null }
  }
}
</script>
