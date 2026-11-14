import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import el from './locales/el.json';
import en from './locales/en.json';

export type Locale = 'en' | 'el';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, el: { translation: el } },
  lng: 'en',
  fallbackLng: 'en',
  returnEmptyString: false,
  interpolation: { escapeValue: false },
});

export default i18n;
