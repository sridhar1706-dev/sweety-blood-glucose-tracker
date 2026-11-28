import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '../api/client'
import { readingsApi } from '../api/readings'
import type { Reading, ReadingInput } from '../types/api'

export function useReadingActions() {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Reading | null>(null)
  const [deleting, setDeleting] = useState<Reading | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const refresh = async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ['readings'] }), queryClient.invalidateQueries({ queryKey: ['reports'] })]) }
  const saveMutation = useMutation({
    mutationFn: ({ input, reading }: { input: ReadingInput; reading?: Reading | null }) => reading ? readingsApi.update(reading.id, input) : readingsApi.create(input),
    onSuccess: async (_, variables) => { await refresh(); toast.success(variables.reading ? 'Reading updated' : 'Reading added'); setFormOpen(false); setEditing(null) },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  const deleteMutation = useMutation({
    mutationFn: readingsApi.remove,
    onSuccess: async () => { await refresh(); toast.success('Reading deleted'); setDeleting(null) },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
  return {
    formOpen, editing, deleting,
    openAdd: () => { setEditing(null); setFormOpen(true) },
    openEdit: (reading: Reading) => { setEditing(reading); setFormOpen(true) },
    closeForm: () => { setFormOpen(false); setEditing(null) },
    setDeleting,
    save: async (input: ReadingInput) => {
      try { await saveMutation.mutateAsync({ input, reading: editing }) } catch { /* The mutation displays the API error. */ }
    },
    confirmDelete: async () => {
      if (!deleting) return
      try { await deleteMutation.mutateAsync(deleting.id) } catch { /* The mutation displays the API error. */ }
    },
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
