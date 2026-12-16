type BrandMarkProps = {
  tone?: 'dark' | 'light';
  logo?: string;
};

export function BrandMark({ tone = 'dark', logo }: BrandMarkProps) {
  if (logo) {
    return (
      <div class={`brand brand--${tone} brand--custom`} role="img" aria-label="Original By Kalina">
        <img class="brand__logo" src={logo} alt="" />
      </div>
    );
  }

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
