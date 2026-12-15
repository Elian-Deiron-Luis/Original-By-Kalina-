type BrandMarkProps = {
  tone?: 'dark' | 'light';
};

export function BrandMark({ tone = 'dark' }: BrandMarkProps) {
  return (
    <div class={`brand brand--${tone}`} role="img" aria-label="Original By Kalina">
      <span class="brand__seal" aria-hidden="true">
        K
      </span>
      <span class="brand__words" aria-hidden="true">
        <span class="brand__small">Original By</span>
        <span class="brand__name">Kalina</span>
      </span>
    </div>
  );
}
