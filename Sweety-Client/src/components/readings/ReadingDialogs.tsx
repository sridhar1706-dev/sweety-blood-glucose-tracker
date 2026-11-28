import type { ReturnTypeUseReadingActions } from '../../types/internal'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { ReadingForm } from './ReadingForm'

export function ReadingDialogs({ actions }: { actions: ReturnTypeUseReadingActions }) {
  return <>
    <Modal open={actions.formOpen} onClose={actions.closeForm} title={actions.editing ? 'Edit reading' : 'Add a reading'} description="Record one value for each daily time slot.">
      <ReadingForm reading={actions.editing} isSubmitting={actions.isSaving} onSubmit={actions.save} onCancel={actions.closeForm} />
    </Modal>
    <Modal open={Boolean(actions.deleting)} onClose={() => actions.setDeleting(null)} title="Delete this reading?" description="This action cannot be undone.">
      <div className="flex justify-end gap-3"><Button variant="secondary" onClick={() => actions.setDeleting(null)}>Keep reading</Button><Button className="bg-rose-700 hover:bg-rose-800" onClick={actions.confirmDelete} disabled={actions.isDeleting}>{actions.isDeleting ? 'Deleting…' : 'Delete reading'}</Button></div>
    </Modal>
  </>
}
