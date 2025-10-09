import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from "@/hooks/use-language";
import { CollectionModal } from "@/components/collection-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Collection, SiteContent } from "@shared/schema";

const catalogRequestSchema = z.object({
  name: z.string().min(1, "Имя обязательно"),
  phone: z.string().min(1, "Телефон обязателен"),
  email: z.string().email("Неверный формат email"),
  collectionId: z.string().optional(),
  message: z.string().optional(),
});

const contactRequestSchema = z.object({
  name: z.string().min(1, "Имя обязательно"),
  phone: z.string().min(1, "Телефон обязателен"),
  email: z.string().email("Неверный формат email"),
  message: z.string().optional(),
});

export default function Home() {
  const { language, toggleLanguage, t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCollection, setSelectedCollection] =
    useState<Collection | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ["/api/collections"],
  });

  const { data: siteContent = [] } = useQuery<SiteContent[]>({
    queryKey: ["/api/site-content"],
  });

  const getContent = (key: string) => {
    const content = siteContent.find((item) => item.key === key);
    return content
      ? language === "ru"
        ? content.contentRu
        : content.contentEn
      : "";
  };

  const getTextStyle = (key: string) => {
    const content = siteContent.find((item) => item.key === key);
    if (!content) return {};

    const style: React.CSSProperties = {};

    if (content.fontFamily && content.fontFamily !== "inherit") {
      style.fontFamily = content.fontFamily;
    }

    if (content.textColor) {
      style.color = content.textColor;
    }

    return style;
  };

  const getSectionStyle = (key: string) => {
    const content = siteContent.find((item) => item.key === key);
    if (
      !content ||
      !content.backgroundType ||
      content.backgroundType === "none"
    ) {
      return {};
    }

    const style: React.CSSProperties = {};

    if (content.backgroundType === "color" && content.backgroundColor) {
      style.backgroundColor = content.backgroundColor;
    } else if (content.backgroundType === "image" && content.backgroundImage) {
      style.backgroundImage = `url(${content.backgroundImage})`;
      style.backgroundSize = "cover";
      style.backgroundPosition = "center";
    }

    if (
      content.backgroundOpacity &&
      parseInt(content.backgroundOpacity) < 100
    ) {
      const opacity = parseInt(content.backgroundOpacity) / 100;
      style.position = "relative";
    }

    if (content.backgroundBlur && parseInt(content.backgroundBlur) > 0) {
      style.position = "relative";
    }

    return style;
  };

  const getSectionOverlay = (key: string) => {
    const content = siteContent.find((item) => item.key === key);
    console.log("getSectionOverlay for", key, ":", content);
    if (
      !content ||
      !content.backgroundType ||
      content.backgroundType === "none"
    ) {
      return null;
    }

    const hasOverlay =
      (content.backgroundOpacity &&
        parseInt(content.backgroundOpacity) < 100) ||
      (content.backgroundBlur && parseInt(content.backgroundBlur) > 0);

    console.log(
      "hasOverlay:",
      hasOverlay,
      "opacity:",
      content.backgroundOpacity,
      "blur:",
      content.backgroundBlur,
    );

    if (!hasOverlay) return null;

    const blur = content.backgroundBlur ? parseInt(content.backgroundBlur) : 0;
    const opacityPercent = content.backgroundOpacity
      ? parseInt(content.backgroundOpacity)
      : 100;
    const darkenAmount = (100 - opacityPercent) / 100;

    console.log("Overlay styles:", { blur, darkenAmount, opacityPercent });

    return (
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundColor: `rgba(0, 0, 0, ${darkenAmount})`,
          backdropFilter: blur > 0 ? `blur(${blur}px)` : "none",
          pointerEvents: "none",
        }}
      />
    );
  };

  const hasCustomBackground = (key: string) => {
    const content = siteContent.find((item) => item.key === key);
    return (
      content && content.backgroundType && content.backgroundType !== "none"
    );
  };

  const catalogRequestMutation = useMutation({
    mutationFn: async (data: z.infer<typeof catalogRequestSchema>) => {
      const response = await apiRequest("POST", "/api/catalog-requests", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Заявка отправлена",
        description: "Мы свяжемся с вами в ближайшее время",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/catalog-requests"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось отправить заявку. Попробуйте еще раз.",
        variant: "destructive",
      });
    },
  });

  const contactRequestMutation = useMutation({
    mutationFn: async (data: z.infer<typeof contactRequestSchema>) => {
      const response = await apiRequest("POST", "/api/contact-requests", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Сообщение отправлено",
        description: "Мы ответим вам в ближайшее время",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/contact-requests"] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось отправить сообщение. Попробуйте еще раз.",
        variant: "destructive",
      });
    },
  });

  const catalogForm = useForm<z.infer<typeof catalogRequestSchema>>({
    resolver: zodResolver(catalogRequestSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      message: "",
    },
  });

  const contactForm = useForm<z.infer<typeof contactRequestSchema>>({
    resolver: zodResolver(contactRequestSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      message: "",
    },
  });

  const onCatalogSubmit = (data: z.infer<typeof catalogRequestSchema>) => {
    catalogRequestMutation.mutate(data);
    catalogForm.reset();
  };

  const onContactSubmit = (data: z.infer<typeof contactRequestSchema>) => {
    contactRequestMutation.mutate(data);
    contactForm.reset();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm shadow-sm z-50">
        <nav className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">A</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-primary">AMANDA</h1>
                <p className="text-xs text-muted-foreground">BRAND</p>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <a
                href="#about"
                className="text-foreground hover:text-secondary transition-colors"
              >
                {language === "ru" ? "О нас" : "About Us"}
              </a>
              <a
                href="#collections"
                className="text-foreground hover:text-secondary transition-colors"
              >
                {language === "ru" ? "Коллекции" : "Collections"}
              </a>
              <a
                href="#why-us"
                className="text-foreground hover:text-secondary transition-colors"
              >
                {language === "ru" ? "Почему мы?" : "Why Us?"}
              </a>
              <a
                href="#contacts"
                className="text-foreground hover:text-secondary transition-colors"
              >
                {language === "ru" ? "Контакты" : "Contacts"}
              </a>
            </div>

            {/* Language Switcher & Contact */}
            <div className="hidden md:flex items-center space-x-4">
              <div className="flex items-center border rounded-lg overflow-hidden">
                <button
                  onClick={() => language === "en" && toggleLanguage()}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    language === "ru"
                      ? "bg-primary text-white"
                      : "bg-white text-muted-foreground hover:bg-muted"
                  }`}
                  data-testid="button-language-ru"
                >
                  RU
                </button>
                <button
                  onClick={() => language === "ru" && toggleLanguage()}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    language === "en"
                      ? "bg-primary text-white"
                      : "bg-white text-muted-foreground hover:bg-muted"
                  }`}
                  data-testid="button-language-en"
                >
                  EN
                </button>
              </div>
              <a
                href="tel:‪+996700696195‬"
                className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                data-testid="link-phone"
              >
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
                <span>‪+996 700 696 195‬</span>
              </a>
            </div>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </Button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-4 pb-4 border-t border-border">
              <div className="flex flex-col space-y-3 pt-4">
                <a
                  href="#about"
                  className="text-foreground hover:text-secondary transition-colors"
                >
                  {language === "ru" ? "О нас" : "About Us"}
                </a>
                <a
                  href="#collections"
                  className="text-foreground hover:text-secondary transition-colors"
                >
                  {language === "ru" ? "Коллекции" : "Collections"}
                </a>
                <a
                  href="#why-us"
                  className="text-foreground hover:text-secondary transition-colors"
                >
                  {language === "ru" ? "Почему мы?" : "Why Us?"}
                </a>
                <a
                  href="#contacts"
                  className="text-foreground hover:text-secondary transition-colors"
                >
                  {language === "ru" ? "Контакты" : "Contacts"}
                </a>
                <div className="flex border rounded-lg overflow-hidden w-fit pt-2">
                  <button
                    onClick={() => language === "en" && toggleLanguage()}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      language === "ru"
                        ? "bg-primary text-white"
                        : "bg-white text-muted-foreground"
                    }`}
                  >
                    RU
                  </button>
                  <button
                    onClick={() => language === "ru" && toggleLanguage()}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      language === "en"
                        ? "bg-primary text-white"
                        : "bg-white text-muted-foreground"
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>
            </div>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <section
        id="about"
        className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden"
        style={getSectionStyle("hero.title")}
      >
        {!hasCustomBackground("hero.title") && (
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&h=1200"
              alt="Amanda Brand Factory"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 hero-gradient"></div>
          </div>
        )}
        {getSectionOverlay("hero.title")}

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl animate-fade-in">
            <h2
              className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight"
              style={getTextStyle("hero.title")}
            >
              {getContent("hero.title") ||
                (language === "ru" ? (
                  <>
                    ШВЕЙНОЕ ПРОИЗВОДСТВО
                    <br />
                    <span className="text-secondary">AMANDA BRAND</span>
                  </>
                ) : (
                  <>
                    SEWING FACTORY
                    <br />
                    <span className="text-secondary">AMANDA BRAND</span>
                  </>
                ))}
            </h2>
            <p
              className="text-xl md:text-2xl text-white/90 mb-8 leading-relaxed"
              style={getTextStyle("hero.subtitle")}
            >
              {getContent("hero.subtitle") ||
                (language === "ru"
                  ? "Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии, предлагающее полный цикл производства одежды под ключ."
                  : "The first intelligent sewing enterprise in Kyrgyzstan and Central Asia, offering a complete cycle of clothing production turnkey.")}
            </p>
            <p
              className="text-lg text-white/80 mb-12 max-w-3xl"
              style={getTextStyle("hero.description")}
            >
              {getContent("hero.description") ||
                (language === "ru"
                  ? "Занимаемся оптовым пошивом одежды (рубашки, блузки и платья) под ключ под бренд для селлеров маркетплейсов, для брендов одежды, а также для магазинов одежды и школ."
                  : "We engage in wholesale clothing manufacturing (shirts, blouses, and dresses) turnkey under brand for marketplace sellers, clothing brands, as well as for clothing stores and schools.")}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 animate-slide-up">
              <a
                href="https://wa.me/996700696195"
                className="inline-flex items-center justify-center space-x-2 bg-accent text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-accent/90 transition-all shadow-lg hover:shadow-xl"
                data-testid="link-whatsapp"
              >
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                <span>WhatsApp</span>
              </a>
              <a
                href="https://t.me/amandabrandkg"
                className="inline-flex items-center justify-center space-x-2 bg-white/10 backdrop-blur-sm text-white border-2 border-white/30 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-white/20 transition-all"
                data-testid="link-telegram"
              >
                <svg
                  className="w-6 h-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                </svg>
                <span>Telegram</span>
              </a>
            </div>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
          <div className="animate-bounce-subtle">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Collections Section */}
      <section
        id="collections"
        className={`relative py-20 overflow-hidden ${!hasCustomBackground("collections.title") ? "bg-muted" : ""}`}
        style={getSectionStyle("collections.title")}
      >
        {getSectionOverlay("collections.title")}
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h3
              className="text-4xl md:text-5xl font-bold text-primary mb-4 font-serif"
              style={getTextStyle("collections.title")}
            >
              {getContent("collections.title") ||
                (language === "ru" ? "Наши коллекции" : "Our Collections")}
            </h3>
            <p
              className="text-xl text-muted-foreground max-w-3xl mx-auto"
              style={getTextStyle("collections.description")}
            >
              {getContent("collections.description") ||
                (language === "ru"
                  ? "Оставьте свои контактные данные и получите доступ к нашим эксклюзивным коллекциям"
                  : "Leave your contact details and get access to our exclusive collections")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {collections.map((collection: Collection) => (
              <Card
                key={collection.id}
                className="collection-card bg-card rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all cursor-pointer"
                onClick={() => setSelectedCollection(collection)}
                data-testid={`card-collection-${collection.id}`}
              >
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={
                      collection.images[0] ||
                      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600"
                    }
                    alt={
                      language === "ru" ? collection.name : collection.nameEn
                    }
                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <h4 className="text-2xl font-bold text-white mb-2">
                      {language === "ru" ? collection.name : collection.nameEn}
                    </h4>
                  </div>
                </div>
                <CardContent className="p-6">
                  <p className="text-muted-foreground">
                    {language === "ru"
                      ? collection.description
                      : collection.descriptionEn}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section
        id="why-us"
        className={`relative py-20 overflow-hidden ${!hasCustomBackground("why_us.title") ? "bg-background" : ""}`}
        style={getSectionStyle("why_us.title")}
      >
        {getSectionOverlay("why_us.title")}
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h3
              className="text-4xl md:text-5xl font-bold text-primary mb-4 font-serif"
              style={getTextStyle("why_us.title")}
            >
              {getContent("why_us.title") ||
                (language === "ru"
                  ? "Почему клиенты выбирают нас?"
                  : "Why do clients choose us?")}
            </h3>
            <p
              className="text-xl text-muted-foreground max-w-3xl mx-auto"
              style={getTextStyle("why_us.description")}
            >
              {getContent("why_us.description")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                ),
                titleRu: "Производство под ключ",
                titleEn: "Turnkey Production",
                descRu: "Полный цикл производства под ваш бренд",
                descEn: "Complete production cycle under your brand",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                ),
                titleRu: "Минимальный заказ 500 ед",
                titleEn: "Minimum order 500 pcs",
                descRu: "Доступные минимальные партии для старта бизнеса",
                descEn: "Affordable minimum batches to start business",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                ),
                titleRu: "Наличие коллекций",
                titleEn: "Available collections",
                descRu: "Готовые коллекции женской, мужской и детской одежды",
                descEn: "Ready collections for women, men and children",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                ),
                titleRu: "Работа по договору",
                titleEn: "Contract work",
                descRu: "Полный пакет документов для экспорта и торговли",
                descEn: "Complete package of documents for export and trade",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                ),
                titleRu: "Автоматизация №1 в ЦА",
                titleEn: "Automation #1 in CA",
                descRu: "Современное автоматизированное производство",
                descEn: "Modern automated production",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                ),
                titleRu: "Качество: брак 0-1.5%",
                titleEn: "Quality: defects 0-1.5%",
                descRu: "Строгий контроль качества на всех этапах производства",
                descEn: "Strict quality control at all stages of production",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                ),
                titleRu: "Своевременная отгрузка",
                titleEn: "Timely delivery",
                descRu: "Четкое соблюдение сроков производства и доставки",
                descEn: "Strict adherence to production and delivery schedules",
              },
              {
                icon: (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                ),
                titleRu: "Доставка по всему миру",
                titleEn: "Worldwide delivery",
                descRu: "Автомобильная, авиа и железнодорожная доставка",
                descEn: "Auto, air and rail delivery",
              },
            ].map((benefit, index) => (
              <div
                key={index}
                className="text-center p-6"
                data-testid={`benefit-${index}`}
              >
                <div className="w-20 h-20 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mx-auto mb-6">
                  {benefit.icon}
                </div>
                <h4 className="text-xl font-bold text-primary mb-3">
                  {language === "ru" ? benefit.titleRu : benefit.titleEn}
                </h4>
                <p className="text-muted-foreground">
                  {language === "ru" ? benefit.descRu : benefit.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Production Stats Section */}
      <section
        className={`relative py-20 text-white overflow-hidden ${!hasCustomBackground("production.title") ? "bg-primary" : ""}`}
        style={getSectionStyle("production.title")}
      >
        {getSectionOverlay("production.title")}
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h3
              className="text-4xl md:text-5xl font-bold mb-4 font-serif"
              style={getTextStyle("production.title")}
            >
              {getContent("production.title") ||
                (language === "ru"
                  ? "Производство №1 в Кыргызстане и ЦА"
                  : "Production #1 in Kyrgyzstan and CA")}
            </h3>
            <p
              className="text-xl text-white/90 max-w-4xl mx-auto"
              style={getTextStyle("production.description")}
            >
              {getContent("production.description") ||
                (language === "ru"
                  ? "Мы используем новейшее оборудование от ведущих мировых производителей для создания высококачественных изделий"
                  : "We use the latest equipment from leading world manufacturers to create high-quality products")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <div
              className="text-center p-8 bg-white/10 backdrop-blur-sm rounded-xl"
              data-testid="stat-years"
            >
              <p className="text-5xl md:text-6xl font-bold text-secondary mb-2 stat-number">
                14+
              </p>
              <p className="text-lg text-white/80">
                {language === "ru"
                  ? "лет успешной работы"
                  : "years of successful work"}
              </p>
            </div>
            <div
              className="text-center p-8 bg-white/10 backdrop-blur-sm rounded-xl"
              data-testid="stat-employees"
            >
              <p className="text-5xl md:text-6xl font-bold text-accent mb-2 stat-number">
                200+
              </p>
              <p className="text-lg text-white/80">
                {language === "ru"
                  ? "сотрудников в штате"
                  : "employees on staff"}
              </p>
            </div>
            <div
              className="text-center p-8 bg-white/10 backdrop-blur-sm rounded-xl"
              data-testid="stat-capacity"
            >
              <p className="text-5xl md:text-6xl font-bold text-white mb-2 stat-number">
                60K
              </p>
              <p className="text-lg text-white/80">
                {language === "ru" ? "изделий в месяц" : "items per month"}
              </p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 md:p-12">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=300"
                alt="Amanda Brand Director"
                className="w-32 h-32 rounded-full object-cover"
              />
              <div className="flex-1 text-center md:text-left">
                <p className="text-xl md:text-2xl text-white mb-4 italic">
                  {language === "ru"
                    ? '"Мы обеспечиваем высочайший уровень качества и современный подход к производству, сочетая инновации и мастерство с помощью сотрудников и автоматизированного оборудования."'
                    : '"We ensure the highest level of quality and modern approach to production, combining innovation and craftsmanship with the help of employees and automated equipment."'}
                </p>
                <p className="font-bold text-white">
                  {language === "ru" ? "Амина Самиева" : "Amina Samieva"}
                </p>
                <p className="text-white/70">
                  {language === "ru"
                    ? "Учредитель и Директор"
                    : "Founder and Director"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contacts" className="py-20 bg-muted">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h3
              className="text-4xl md:text-5xl font-bold text-primary mb-4 font-serif"
              style={getTextStyle("contact.title")}
            >
              {getContent("contact.title") ||
                (language === "ru"
                  ? "Как с нами связаться?"
                  : "How to contact us?")}
            </h3>
            <p
              className="text-xl text-muted-foreground max-w-3xl mx-auto"
              style={getTextStyle("contact.description")}
            >
              {getContent("contact.description")}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Info */}
            <div className="space-y-6">
              <div
                className="flex items-start space-x-4"
                data-testid="contact-phone"
              >
                <div className="w-12 h-12 bg-secondary/10 text-secondary rounded-full flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-lg mb-1">
                    {language === "ru" ? "Телефон:" : "Phone:"}
                  </p>
                  <a
                    href="tel:‪+996700696195‬"
                    className="text-xl text-primary hover:text-secondary transition-colors"
                  >
                    ‪+996 700 696 195‬
                  </a>
                  <p className="text-sm text-muted-foreground">
                    (WhatsApp & Telegram)
                  </p>
                </div>
              </div>

              <div
                className="flex items-start space-x-4"
                data-testid="contact-email"
              >
                <div className="w-12 h-12 bg-secondary/10 text-secondary rounded-full flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-lg mb-1">
                    {language === "ru" ? "Э-Почта:" : "Email:"}
                  </p>
                  <a
                    href="mailto:amandajunusbekova@icloud.com"
                    className="text-xl text-primary hover:text-secondary transition-colors"
                  >
                    amandajunusbekova@icloud.com
                  </a>
                </div>
              </div>

              <div
                className="flex items-start space-x-4"
                data-testid="contact-address"
              >
                <div className="w-12 h-12 bg-secondary/10 text-secondary rounded-full flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-semibold text-lg mb-1">
                    {language === "ru" ? "Адрес:" : "Address:"}
                  </p>
                  <p className="text-lg text-primary">
                    {language === "ru"
                      ? "ул.Западная, 70,\nБишкек, 720045, КР"
                      : "Zapadnaya st. 70,\nBishkek, 720045, KR"}
                  </p>
                </div>
              </div>

              <div className="pt-6">
                <p className="font-semibold text-lg mb-4">
                  {language === "ru"
                    ? "Мы в социальных сетях:"
                    : "Follow us on social media:"}
                </p>
                <div className="flex space-x-4">
                  <a
                    href="https://wa.me/996700696195"
                    className="w-12 h-12 bg-accent/10 hover:bg-accent hover:text-white text-accent rounded-full flex items-center justify-center transition-all"
                    data-testid="social-whatsapp"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                  </a>
                  <a
                    href="https://instagram.com/amanda.brand"
                    className="w-12 h-12 bg-accent/10 hover:bg-accent hover:text-white text-accent rounded-full flex items-center justify-center transition-all"
                    data-testid="social-instagram"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </a>
                  <a
                    href="https://t.me/amandabrand"
                    className="w-12 h-12 bg-accent/10 hover:bg-accent hover:text-white text-accent rounded-full flex items-center justify-center transition-all"
                    data-testid="social-telegram"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <Card className="bg-card rounded-xl shadow-lg">
              <CardContent className="p-8">
                <h4 className="text-2xl font-bold text-primary mb-6">
                  {language === "ru" ? "Остались вопросы?" : "Have questions?"}
                </h4>
                <p className="text-muted-foreground mb-6">
                  {language === "ru"
                    ? "Заполните форму, и наши менеджеры свяжутся с вами"
                    : "Fill out the form and our managers will contact you"}
                </p>

                <Form {...contactForm}>
                  <form
                    onSubmit={contactForm.handleSubmit(onContactSubmit)}
                    className="space-y-6"
                  >
                    <FormField
                      control={contactForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {language === "ru" ? "Имя" : "Name"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder={
                                language === "ru" ? "Ваше имя" : "Your name"
                              }
                              {...field}
                              data-testid="input-contact-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={contactForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {language === "ru"
                              ? "WhatsApp номер"
                              : "WhatsApp number"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="+7 XXX XXX XXX"
                              {...field}
                              data-testid="input-contact-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={contactForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {language === "ru"
                              ? "Электронная почта"
                              : "Email address"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder={
                                language === "ru"
                                  ? "your@email.com"
                                  : "your@email.com"
                              }
                              {...field}
                              data-testid="input-contact-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={contactForm.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {language === "ru"
                              ? "Сообщение (опционально)"
                              : "Message (optional)"}
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              rows={4}
                              placeholder={
                                language === "ru"
                                  ? "Расскажите о вашем проекте..."
                                  : "Tell us about your project..."
                              }
                              {...field}
                              data-testid="textarea-contact-message"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="submit"
                      className="w-full bg-primary text-white hover:bg-primary/90"
                      disabled={contactRequestMutation.isPending}
                      data-testid="button-submit-contact"
                    >
                      {contactRequestMutation.isPending
                        ? language === "ru"
                          ? "Отправка..."
                          : "Sending..."
                        : language === "ru"
                          ? "Отправить заявку"
                          : "Send request"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-primary text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Logo & Description */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">A</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">AMANDA</h1>
                  <p className="text-xs text-white/70">BRAND</p>
                </div>
              </div>
              <p
                className="text-white/80 mb-4"
                style={getTextStyle("footer.description")}
              >
                {getContent("footer.description") ||
                  (language === "ru"
                    ? "Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии"
                    : "The first intelligent sewing enterprise in Kyrgyzstan and Central Asia")}
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-lg font-semibold mb-4">
                {language === "ru" ? "Быстрые ссылки" : "Quick Links"}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#about"
                    className="text-white/70 hover:text-secondary transition-colors"
                  >
                    {language === "ru" ? "О нас" : "About Us"}
                  </a>
                </li>
                <li>
                  <a
                    href="#collections"
                    className="text-white/70 hover:text-secondary transition-colors"
                  >
                    {language === "ru" ? "Коллекции" : "Collections"}
                  </a>
                </li>
                <li>
                  <a
                    href="#why-us"
                    className="text-white/70 hover:text-secondary transition-colors"
                  >
                    {language === "ru" ? "Почему мы" : "Why Us"}
                  </a>
                </li>
                <li>
                  <a
                    href="#contacts"
                    className="text-white/70 hover:text-secondary transition-colors"
                  >
                    {language === "ru" ? "Контакты" : "Contacts"}
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-lg font-semibold mb-4">
                {language === "ru" ? "Контакты" : "Contact"}
              </h4>
              <ul className="space-y-2 text-white/70">
                <li>‪+996 700 696 195‬</li>
                <li>amandajunusbekova@icloud.com</li>
                <li className="text-sm">
                  {language === "ru"
                    ? "ул.Западная, 70,\nБишкек, 720045, КР"
                    : "Zapadnaya st. 70,\nBishkek, 720045, KR"}
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/20 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-white/60 text-center md:text-left">
              &copy; 2024 Amanda Brand.{" "}
              {language === "ru"
                ? "Все права защищены."
                : "All rights reserved."}
            </p>
            <Link
              href="/admin"
              className="text-white/60 hover:text-white text-sm mt-2 md:mt-0"
              data-testid="link-admin"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Collection Modal */}
      <CollectionModal
        collection={selectedCollection}
        onClose={() => setSelectedCollection(null)}
        language={language}
      />
    </div>
  );
}
