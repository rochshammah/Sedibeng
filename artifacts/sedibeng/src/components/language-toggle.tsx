import { Languages } from 'lucide-react';
import { useLanguage } from '../lib/language';

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <button
      type="button"
      className={`language-toggle${compact ? ' language-toggle-compact' : ''}`}
      onClick={() => setLanguage(language === 'en' ? 'tn' : 'en')}
      aria-label={`${t('nav.language')}: ${language === 'en' ? t('nav.english') : t('nav.setswana')}`}
      title={`${t('nav.language')}: ${language === 'en' ? t('nav.english') : t('nav.setswana')}`}
      data-testid="button-language-toggle"
    >
      <Languages size={15} aria-hidden="true" />
      <span>{language === 'en' ? 'EN' : 'TN'}</span>
    </button>
  );
}
