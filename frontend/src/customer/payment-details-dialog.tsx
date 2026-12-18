import { useEffect, useRef } from 'preact/hooks';
import { formatMoney, type Order } from '../shared/demo-data';
import { CloseIcon } from '../shared/icons';
import { BankTable } from './bank-table';
import { getCopy, type Lang } from './i18n';

type PaymentDetailsDialogProps = {
  order: Order;
  lang: Lang;
  onClose: () => void;
};

export function PaymentDetailsDialog({ order, lang, onClose }: PaymentDetailsDialogProps) {
  const t = getCopy(lang);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      class="shop-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        class="shop-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-details-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div class="shop-dialog__head">
          <p class="eyebrow">{t.orders.bankEyebrow(order.id)}</p>
          <h2 id="payment-details-title">{t.orders.bankTitle}</h2>
          <button
            type="button"
            class="shop-dialog__close"
            onClick={onClose}
            aria-label={t.common.close}
          >
            <CloseIcon />
          </button>
        </div>

        <div class="purchase-body">
          <p class="purchase-note">
            <strong>{t.purchase.sendStrong(formatMoney(order.total))}</strong>{' '}
            {t.purchase.bankNoteTail}
          </p>
          <BankTable lang={lang} />
          <div class="shop-dialog__actions">
            <button type="button" class="button button--primary" onClick={onClose}>
              {t.common.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
