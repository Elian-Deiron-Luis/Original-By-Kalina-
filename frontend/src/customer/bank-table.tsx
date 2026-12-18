import { getCopy, type Lang } from './i18n';

export function BankTable({ lang }: { lang: Lang }) {
  const t = getCopy(lang).purchase;
  return (
    <dl class="bank-table">
      <div>
        <dt>{t.bank}</dt>
        <dd>BHD</dd>
      </div>
      <div>
        <dt>{t.accountNumber}</dt>
        <dd class="bank-table__number">12096370019</dd>
      </div>
      <div>
        <dt>{t.accountName}</dt>
        <dd>Stanislav Kalina</dd>
      </div>
      <div>
        <dt>{t.reference}</dt>
        <dd class="bank-table__number">402-2232873-0</dd>
      </div>
    </dl>
  );
}
