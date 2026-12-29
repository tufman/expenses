import type { DisplayTransaction } from '../types'
import { Icon } from './Icons'

interface DeleteTransactionDialogProps {
  transaction: DisplayTransaction
  monthLabel: string
  onClose: () => void
  onDeleteFromMonth: () => void
  onDeleteEntireSeries: () => void
}

export default function DeleteTransactionDialog({
  transaction,
  monthLabel,
  onClose,
  onDeleteFromMonth,
  onDeleteEntireSeries,
}: DeleteTransactionDialogProps) {
  return (
    <div
      className="modal-backdrop"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="transaction-modal delete-transaction-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-transaction-title"
        aria-describedby="delete-transaction-description"
      >
        <div className="modal-heading">
          <div>
            <h2 id="delete-transaction-title">מחיקת תנועה חוזרת</h2>
            <p id="delete-transaction-description">בחרו אילו הופעות למחוק</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="סגירת חלון המחיקה">
            <Icon name="x" />
          </button>
        </div>

        <p className="delete-dialog-description">
          <strong>{transaction.description || 'תנועה חוזרת'}</strong>
        </p>

        <div className="delete-options" role="group" aria-label="אפשרויות מחיקה">
          <button className="delete-option" type="button" onClick={onDeleteFromMonth}>
            <span>
              <strong>מחיקה מחודש {monthLabel} והלאה</strong>
              <small>חודשים קודמים יישארו ללא שינוי.</small>
            </span>
            <Icon name="arrow-left" size={18} />
          </button>
          <button className="delete-option delete-option-danger" type="button" onClick={onDeleteEntireSeries}>
            <span>
              <strong>מחיקה מכל הסדרה</strong>
              <small>מחיקה מכל החודשים, בעבר ובעתיד.</small>
            </span>
            <Icon name="trash" size={18} />
          </button>
        </div>

        <div className="modal-actions">
          <button className="button button-quiet modal-submit" type="button" onClick={onClose}>
            ביטול
          </button>
        </div>
      </section>
    </div>
  )
}
