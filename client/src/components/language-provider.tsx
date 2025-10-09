import { createContext, useContext, useState, type ReactNode } from 'react';

type Language = 'ru' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const translations: Record<Language, Record<string, string>> = {
  ru: {
    'nav.about': 'О нас',
    'nav.collections': 'Коллекции', 
    'nav.why_us': 'Почему мы?',
    'nav.contacts': 'Контакты',
    'hero.title': 'ШВЕЙНАЯ ФАБРИКА',
    'hero.subtitle': 'AMANDA PREMIUM',
    'hero.description': 'Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии, предлагающее полный цикл производства одежды под ключ.',
    'collections.title': 'Наши коллекции',
    'collections.description': 'Оставьте свои контактные данные и получите доступ к нашим эксклюзивным коллекциям',
    'form.name': 'Ваше имя',
    'form.phone': 'Ваш WhatsApp номер', 
    'form.email': 'Электронная почта',
    'form.message': 'Сообщение (опционально)',
    'form.submit.catalog': 'Получить каталог',
    'form.submit.contact': 'Отправить заявку',
    'contact.title': 'Как с нами связаться?',
    'contact.phone': 'Телефон:',
    'contact.email': 'Э-Почта:',
    'contact.address': 'Адрес:',
  },
  en: {
    'nav.about': 'About Us',
    'nav.collections': 'Collections',
    'nav.why_us': 'Why Us?', 
    'nav.contacts': 'Contacts',
    'hero.title': 'SEWING FACTORY',
    'hero.subtitle': 'AMANDA PREMIUM',
    'hero.description': 'The first intelligent sewing enterprise in Kyrgyzstan and Central Asia, offering a complete cycle of clothing production turnkey.',
    'collections.title': 'Our Collections',
    'collections.description': 'Leave your contact details and get access to our exclusive collections',
    'form.name': 'Your name',
    'form.phone': 'Your WhatsApp number',
    'form.email': 'Email address', 
    'form.message': 'Message (optional)',
    'form.submit.catalog': 'Get Catalog',
    'form.submit.contact': 'Send Request',
    'contact.title': 'How to contact us?',
    'contact.phone': 'Phone:',
    'contact.email': 'Email:',
    'contact.address': 'Address:',
  },
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('ru');

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ru' ? 'en' : 'ru');
  };

  const t = (key: string) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{
      language,
      setLanguage,
      toggleLanguage,
      t,
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
