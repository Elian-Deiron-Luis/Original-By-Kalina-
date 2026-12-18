import { getCopy, type Lang } from '../customer/i18n';
import { GlobeIcon } from './icons';

type LanguageToggleProps = {
  lang: Lang;
  onChange: (lang: Lang) => void;
};

export function LanguageToggle({ lang, onChange }: LanguageToggleProps) {
  const copy = getCopy(lang);
  const next: Lang = lang === 'en' ? 'es' : 'en';
  return (
    <button
      type="button"
      class="lang-toggle"
      aria-label={copy.language.switchAria}
      title={copy.language.switchAria}
      onClick={() => onChange(next)}
    >
      <GlobeIcon />
      <span>{copy.language.switchLabel}</span>
    </button>
  );
}
