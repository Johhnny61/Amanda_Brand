import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Save, Edit, Image as ImageIcon } from 'lucide-react';
import type { SiteContent } from '@shared/schema';

// Определение структуры полей для каждого элемента
const elementSchema = z.object({
  contentRu: z.string().min(1, "Текст на русском обязателен"),
  contentEn: z.string().min(1, "Текст на английском обязателен"),
  fontFamily: z.string().default('inherit'),
  textColor: z.string().default('#000000'),
});

// Схема для настроек фона секции
const backgroundSchema = z.object({
  backgroundType: z.enum(['color', 'image', 'none']).optional(),
  backgroundColor: z.string().optional(),
  backgroundImage: z.string().optional(),
  backgroundOpacity: z.string().optional(),
  backgroundBlur: z.string().optional(),
});

// Определение секций и их элементов
const sections = [
  {
    id: 'hero',
    label: 'Секция Герой',
    description: 'Главная секция на верхней части сайта',
    elements: [
      { key: 'hero.title', label: 'Заголовок героя', type: 'text' as const },
      { key: 'hero.subtitle', label: 'Подзаголовок героя', type: 'text' as const },
      { key: 'hero.description', label: 'Описание героя', type: 'textarea' as const },
      { key: 'hero.details', label: 'Детали героя', type: 'textarea' as const },
    ],
    hasBackground: true,
  },
  {
    id: 'collections',
    label: 'Секция Коллекции',
    description: 'Секция с каталогом коллекций',
    elements: [
      { key: 'collections.title', label: 'Заголовок коллекций', type: 'text' as const },
      { key: 'collections.description', label: 'Описание коллекций', type: 'textarea' as const },
    ],
    hasBackground: true,
  },
  {
    id: 'why_us',
    label: 'Секция "Почему мы"',
    description: 'Секция с преимуществами компании',
    elements: [
      { key: 'why_us.title', label: 'Заголовок "Почему мы"', type: 'text' as const },
      { key: 'why_us.description', label: 'Описание "Почему мы"', type: 'textarea' as const },
    ],
    hasBackground: true,
  },
  {
    id: 'production',
    label: 'Секция Производство',
    description: 'Секция о производственных возможностях',
    elements: [
      { key: 'production.title', label: 'Заголовок производства', type: 'text' as const },
      { key: 'production.description', label: 'Описание производства', type: 'textarea' as const },
    ],
    hasBackground: true,
  },
  {
    id: 'contact',
    label: 'Секция Контакты',
    description: 'Секция с контактной формой',
    elements: [
      { key: 'contact.title', label: 'Заголовок контактов', type: 'text' as const },
      { key: 'contact.description', label: 'Описание контактов', type: 'textarea' as const },
    ],
    hasBackground: false,
  },
  {
    id: 'footer',
    label: 'Секция Футер',
    description: 'Подвал сайта',
    elements: [
      { key: 'footer.description', label: 'Описание в футере', type: 'textarea' as const },
    ],
    hasBackground: false,
  },
];

// Доступные шрифты
const fonts = [
  { value: 'Inter', label: 'Inter (Sans-serif)' },
  { value: 'Montserrat', label: 'Montserrat (Heading)' },
  { value: 'Playfair Display', label: 'Playfair Display (Serif)' },
  { value: 'inherit', label: 'По умолчанию' },
];

export function ContentEditor() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState<typeof sections[0] | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: siteContent = [] } = useQuery<SiteContent[]>({
    queryKey: ['/api/site-content'],
  });

  // Создаем динамическую схему на основе выбранной секции
  const createSectionSchema = (section: typeof sections[0]) => {
    const schema: any = {};
    
    section.elements.forEach(element => {
      schema[element.key] = elementSchema;
    });
    
    if (section.hasBackground) {
      // Добавляем настройки фона для первого элемента секции (они применятся ко всей секции)
      const firstKey = section.elements[0].key;
      schema[firstKey] = elementSchema.merge(backgroundSchema);
    }
    
    return z.object(schema);
  };

  const form = useForm<any>({
    defaultValues: {},
    shouldUnregister: false, // Важно: поля не отключаются при скрытии вкладок
  });

  // Обновляем форму при изменении выбранной секции
  useEffect(() => {
    if (!selectedSection) return;
    
    // Создаем правильно вложенную структуру для React Hook Form
    const nestedDefaults: any = {};
    
    selectedSection.elements.forEach(element => {
      const content = siteContent.find(c => c.key === element.key);
      const parts = element.key.split('.'); // например ["hero", "title"]
      
      // Создаем вложенную структуру
      let current = nestedDefaults;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) current[parts[i]] = {};
        current = current[parts[i]];
      }
      
      const lastPart = parts[parts.length - 1];
      current[lastPart] = {
        contentRu: content?.contentRu || `[${element.label} - RU]`,
        contentEn: content?.contentEn || `[${element.label} - EN]`,
        fontFamily: content?.fontFamily || 'inherit',
        textColor: content?.textColor || '#000000',
      };
      
      // Для первого элемента добавляем настройки фона (если секция поддерживает фон)
      if (selectedSection.hasBackground && element === selectedSection.elements[0]) {
        current[lastPart].backgroundType = content?.backgroundType || 'none';
        current[lastPart].backgroundColor = content?.backgroundColor || '#ffffff';
        current[lastPart].backgroundImage = content?.backgroundImage || '';
        current[lastPart].backgroundOpacity = content?.backgroundOpacity || '100';
        current[lastPart].backgroundBlur = content?.backgroundBlur || '0';
      }
    });
    
    // Синхронный reset с правильными вложенными defaults
    form.reset(nestedDefaults, { keepDefaultValues: true });
  }, [selectedSection, siteContent]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('Form data before save (nested):', data);
      
      // Обходим вложенную структуру для извлечения элементов секции
      const payloads: any[] = [];
      
      // data имеет вид: { hero: { title: {...}, subtitle: {...} } }
      Object.entries(data).forEach(([sectionKey, sectionData]: [string, any]) => {
        Object.entries(sectionData).forEach(([elementKey, elementData]: [string, any]) => {
          const fullKey = `${sectionKey}.${elementKey}`;
          const payload = {
            key: fullKey,
            ...elementData,
          };
          console.log('Sending payload for', fullKey, ':', payload);
          payloads.push(apiRequest('POST', '/api/site-content', payload));
        });
      });
      
      await Promise.all(payloads);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/site-content'] });
      toast({
        title: "Успешно",
        description: "Секция обновлена",
      });
      setIsDialogOpen(false);
      setSelectedSection(null);
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить секцию",
        variant: "destructive",
      });
    },
  });

  const handleEditSection = (section: typeof sections[0]) => {
    setSelectedSection(section);
    setIsDialogOpen(true);
  };

  const onSubmit = (data: any) => {
    console.log('onSubmit called with data:', data);
    updateMutation.mutate(data);
  };

  const onError = (errors: any) => {
    console.log('Form validation errors:', errors);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Редактор контента</CardTitle>
          <CardDescription>Управление текстовым контентом и фонами по секциям</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sections.map(section => (
              <Card key={section.id} className="border-2" data-testid={`card-section-${section.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{section.label}</CardTitle>
                      <CardDescription className="text-sm">{section.description}</CardDescription>
                    </div>
                    <Button 
                      onClick={() => handleEditSection(section)}
                      variant="outline"
                      size="sm"
                      data-testid={`button-edit-section-${section.id}`}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Редактировать
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedSection?.label}</DialogTitle>
          </DialogHeader>

          {selectedSection && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit, onError)} className="space-y-6">
                {/* Элементы секции */}
                {selectedSection.elements.map((element, index) => (
                  <Card key={element.key} className="p-4">
                    <h3 className="font-semibold mb-4">{element.label}</h3>
                    
                    <Tabs defaultValue="ru" className="w-full">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="ru">Русский</TabsTrigger>
                        <TabsTrigger value="en">English</TabsTrigger>
                        <TabsTrigger value="style">Стиль</TabsTrigger>
                      </TabsList>

                      <TabsContent value="ru" className="space-y-4" forceMount>
                        <FormField
                          control={form.control}
                          name={`${element.key}.contentRu`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Текст на русском</FormLabel>
                              <FormControl>
                                {element.type === 'text' ? (
                                  <Input {...field} data-testid={`input-${element.key}-ru`} />
                                ) : (
                                  <Textarea {...field} rows={4} data-testid={`textarea-${element.key}-ru`} />
                                )}
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TabsContent>

                      <TabsContent value="en" className="space-y-4" forceMount>
                        <FormField
                          control={form.control}
                          name={`${element.key}.contentEn`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Text in English</FormLabel>
                              <FormControl>
                                {element.type === 'text' ? (
                                  <Input {...field} data-testid={`input-${element.key}-en`} />
                                ) : (
                                  <Textarea {...field} rows={4} data-testid={`textarea-${element.key}-en`} />
                                )}
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TabsContent>

                      <TabsContent value="style" className="space-y-4" forceMount>
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name={`${element.key}.fontFamily`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Шрифт</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid={`select-${element.key}-font`}>
                                      <SelectValue placeholder="Выберите шрифт" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {fonts.map(font => (
                                      <SelectItem key={font.value} value={font.value}>
                                        {font.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`${element.key}.textColor`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Цвет текста</FormLabel>
                                <FormControl>
                                  <div className="flex gap-2">
                                    <Input 
                                      type="color" 
                                      {...field} 
                                      className="w-20 h-10"
                                      data-testid={`color-${element.key}`}
                                    />
                                    <Input 
                                      {...field} 
                                      placeholder="#000000"
                                      data-testid={`input-${element.key}-color`}
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </TabsContent>
                    </Tabs>

                    {/* Настройки фона для первого элемента секции */}
                    {selectedSection.hasBackground && index === 0 && (
                      <div className="mt-6 pt-6 border-t">
                        <h4 className="font-semibold mb-4">Фон секции</h4>
                        
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name={`${element.key}.backgroundType`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Тип фона</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid={`select-bg-type-${selectedSection.id}`}>
                                      <SelectValue placeholder="Выберите тип фона" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="none">Без фона</SelectItem>
                                    <SelectItem value="color">Цвет</SelectItem>
                                    <SelectItem value="image">Изображение</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {form.watch(`${element.key}.backgroundType`) === 'color' && (
                            <FormField
                              control={form.control}
                              name={`${element.key}.backgroundColor`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Цвет фона</FormLabel>
                                  <FormControl>
                                    <div className="flex gap-2">
                                      <Input 
                                        type="color" 
                                        {...field} 
                                        className="w-20 h-10"
                                        data-testid={`color-bg-${selectedSection.id}`}
                                      />
                                      <Input 
                                        {...field} 
                                        placeholder="#ffffff"
                                        data-testid={`input-bg-color-${selectedSection.id}`}
                                      />
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {form.watch(`${element.key}.backgroundType`) === 'image' && (
                            <FormField
                              control={form.control}
                              name={`${element.key}.backgroundImage`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>URL изображения</FormLabel>
                                  <FormControl>
                                    <Input 
                                      {...field} 
                                      placeholder="https://example.com/image.jpg"
                                      data-testid={`input-bg-image-${selectedSection.id}`}
                                    />
                                  </FormControl>
                                  <FormDescription>Укажите URL изображения для фона</FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {form.watch(`${element.key}.backgroundType`) !== 'none' && (
                            <>
                              <FormField
                                control={form.control}
                                name={`${element.key}.backgroundOpacity`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Затемнение фона: {100 - parseInt(field.value || '100')}%</FormLabel>
                                    <div className="flex gap-4 items-center">
                                      <FormControl>
                                        <Slider
                                          min={0}
                                          max={100}
                                          step={5}
                                          value={[parseInt(field.value || '100')]}
                                          onValueChange={(vals) => {
                                            field.onChange(vals[0].toString());
                                            form.setValue(`${element.key}.backgroundOpacity`, vals[0].toString());
                                          }}
                                          className="flex-1"
                                          data-testid={`slider-bg-opacity-${selectedSection.id}`}
                                        />
                                      </FormControl>
                                      <Input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="5"
                                        value={field.value || '100'}
                                        onChange={(e) => {
                                          field.onChange(e.target.value);
                                          form.setValue(`${element.key}.backgroundOpacity`, e.target.value);
                                        }}
                                        className="w-20"
                                        data-testid={`input-bg-opacity-${selectedSection.id}`}
                                      />
                                    </div>
                                    <FormDescription>
                                      Регулируйте затемнение фона (0% - полное затемнение, 100% - без затемнения)
                                    </FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <FormField
                                control={form.control}
                                name={`${element.key}.backgroundBlur`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Размытие: {field.value}px</FormLabel>
                                    <div className="flex gap-4 items-center">
                                      <FormControl>
                                        <Slider
                                          min={0}
                                          max={50}
                                          step={2}
                                          value={[parseInt(field.value || '0')]}
                                          onValueChange={(vals) => {
                                            field.onChange(vals[0].toString());
                                            form.setValue(`${element.key}.backgroundBlur`, vals[0].toString());
                                          }}
                                          className="flex-1"
                                          data-testid={`slider-bg-blur-${selectedSection.id}`}
                                        />
                                      </FormControl>
                                      <Input
                                        type="number"
                                        min="0"
                                        max="50"
                                        step="2"
                                        value={field.value || '0'}
                                        onChange={(e) => {
                                          field.onChange(e.target.value);
                                          form.setValue(`${element.key}.backgroundBlur`, e.target.value);
                                        }}
                                        className="w-20"
                                        data-testid={`input-bg-blur-${selectedSection.id}`}
                                      />
                                    </div>
                                    <FormDescription>Регулируйте размытие фона</FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </Card>
                ))}

                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false);
                      setSelectedSection(null);
                    }}
                    data-testid="button-cancel-section"
                  >
                    Отмена
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={updateMutation.isPending}
                    data-testid="button-save-section"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {updateMutation.isPending ? 'Сохранение...' : 'Сохранить секцию'}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
