import { useQuery } from '@tanstack/react-query';
import type { SiteContent } from '@shared/schema';

export interface TranslationKeys {
  'hero.title': string;
  'hero.subtitle': string;
  'hero.description': string;
  'hero.details': string;
  'collections.title': string;
  'collections.description': string;
  'why_us.title': string;
  'why_us.description': string;
  'production.title': string;
  'production.description': string;
  'contact.title': string;
  'contact.description': string;
  'footer.description': string;
}

// Default translations as fallback
export const defaultTranslations: Record<'ru' | 'en', Partial<TranslationKeys>> = {
  ru: {
    'hero.title': 'ШВЕЙНАЯ ФАБРИКА',
    'hero.subtitle': 'AMANDA PREMIUM',
    'hero.description': 'Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии, предлагающее полный цикл производства одежды под ключ.',
    'hero.details': 'Занимаемся оптовым пошивом одежды (рубашки, блузки и платья) под ключ под бренд для селлеров маркетплейсов, для брендов одежды, а также для магазинов одежды и школ.',
    'collections.title': 'Наши коллекции',
    'collections.description': 'Оставьте свои контактные данные и получите доступ к нашим эксклюзивным коллекциям',
    'why_us.title': 'Почему клиенты выбирают нас?',
    'why_us.description': 'Мы предлагаем полный цикл производства с гарантией качества и своевременной доставки',
    'production.title': 'Производство №1 в Кыргызстане и ЦА',
    'production.description': 'Мы используем новейшее оборудование от ведущих мировых производителей для создания высококачественных изделий',
    'contact.title': 'Как с нами связаться?',
    'contact.description': 'Свяжитесь с нами удобным способом, мы всегда готовы ответить на ваши вопросы',
    'footer.description': 'Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии',
  },
  en: {
    'hero.title': 'SEWING FACTORY',
    'hero.subtitle': 'AMANDA PREMIUM',
    'hero.description': 'The first intelligent sewing enterprise in Kyrgyzstan and Central Asia, offering a complete cycle of clothing production turnkey.',
    'hero.details': 'We engage in wholesale clothing manufacturing (shirts, blouses, and dresses) turnkey under brand for marketplace sellers, clothing brands, as well as for clothing stores and schools.',
    'collections.title': 'Our Collections',
    'collections.description': 'Leave your contact details and get access to our exclusive collections',
    'why_us.title': 'Why do clients choose us?',
    'why_us.description': 'We offer a complete production cycle with quality guarantee and timely delivery',
    'production.title': 'Production #1 in Kyrgyzstan and CA',
    'production.description': 'We use the latest equipment from leading world manufacturers to create high-quality products',
    'contact.title': 'How to contact us?',
    'contact.description': 'Contact us in a convenient way, we are always ready to answer your questions',
    'footer.description': 'The first intelligent sewing enterprise in Kyrgyzstan and Central Asia',
  },
};

export function useTranslations(language: 'ru' | 'en') {
  const { data: siteContent = [] } = useQuery<SiteContent[]>({
    queryKey: ['/api/site-content'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const getTranslation = (key: keyof TranslationKeys): string => {
    // Try to get from database first
    const dbContent = siteContent.find(content => content.key === key);
    if (dbContent) {
      return language === 'ru' ? dbContent.contentRu : dbContent.contentEn;
    }

    // Fallback to default translations
    return defaultTranslations[language][key] || key;
  };

  return {
    t: getTranslation,
    isLoading: false, // Since we have fallbacks, we're never really loading
  };
}

export function createSEOMetadata(language: 'ru' | 'en', siteContent: SiteContent[] = []) {
  const getContent = (key: keyof TranslationKeys) => {
    const dbContent = siteContent.find(content => content.key === key);
    if (dbContent) {
      return language === 'ru' ? dbContent.contentRu : dbContent.contentEn;
    }
    return defaultTranslations[language][key] || '';
  };

  return {
    title: language === 'ru' 
      ? 'Amanda Premium - Швейная фабрика премиум класса | Производство одежды под ключ'
      : 'Amanda Premium - Premium sewing factory | Turnkey clothing production',
    description: language === 'ru'
      ? 'Первое интеллектуальное швейное предприятие в Кыргызстане. Оптовый пошив рубашек, блузок, платьев под ключ для маркетплейсов и брендов одежды.'
      : 'The first intelligent sewing enterprise in Kyrgyzstan. Wholesale manufacturing of shirts, blouses, dresses turnkey for marketplaces and clothing brands.',
    keywords: language === 'ru'
      ? 'швейная фабрика, производство одежды, оптовый пошив, рубашки, блузки, платья, Кыргызстан, amanda premium'
      : 'sewing factory, clothing production, wholesale manufacturing, shirts, blouses, dresses, Kyrgyzstan, amanda premium',
    ogTitle: `${getContent('hero.subtitle')} - ${getContent('hero.title')}`,
    ogDescription: getContent('hero.description'),
  };
}
