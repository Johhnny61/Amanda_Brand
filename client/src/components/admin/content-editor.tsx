import { useState } from 'react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Save, Edit, Globe, FileText, Palette, Image as ImageIcon } from 'lucide-react';
import type { SiteContent } from '@shared/schema';

const contentSchema = z.object({
  key: z.string().min(1, "Ключ обязателен"),
  contentRu: z.string().min(1, "Контент на русском обязателен"),
  contentEn: z.string().min(1, "Контент на английском обязателен"),
  backgroundType: z.enum(['color', 'image', 'none']).optional(),
  backgroundColor: z.string().optional(),
  backgroundImage: z.string().optional(),
  backgroundOpacity: z.string().optional(),
  backgroundBlur: z.string().optional(),
});

const contentKeys = [
  {
    key: 'hero.title',
    label: 'Заголовок героя',
    description: 'Основной заголовок на главной странице',
    type: 'text' as const,
  },
  {
    key: 'hero.subtitle',
    label: 'Подзаголовок героя',
    description: 'Подзаголовок на главной странице',
    type: 'text' as const,
  },
  {
    key: 'hero.description',
    label: 'Описание героя',
    description: 'Основное описание компании',
    type: 'textarea' as const,
  },
  {
    key: 'hero.details',
    label: 'Детали героя',
    description: 'Дополнительная информация о компании',
    type: 'textarea' as const,
  },
  {
    key: 'collections.title',
    label: 'Заголовок коллекций',
    description: 'Заголовок секции коллекций',
    type: 'text' as const,
  },
  {
    key: 'collections.description',
    label: 'Описание коллекций',
    description: 'Описание секции коллекций',
    type: 'textarea' as const,
  },
  {
    key: 'why_us.title',
    label: 'Заголовок "Почему мы"',
    description: 'Заголовок секции преимуществ',
    type: 'text' as const,
  },
  {
    key: 'why_us.description',
    label: 'Описание "Почему мы"',
    description: 'Описание секции преимуществ',
    type: 'textarea' as const,
  },
  {
    key: 'production.title',
    label: 'Заголовок производства',
    description: 'Заголовок секции о производстве',
    type: 'text' as const,
  },
  {
    key: 'production.description',
    label: 'Описание производства',
    description: 'Описание возможностей производства',
    type: 'textarea' as const,
  },
  {
    key: 'contact.title',
    label: 'Заголовок контактов',
    description: 'Заголовок секции контактов',
    type: 'text' as const,
  },
  {
    key: 'contact.description',
    label: 'Описание контактов',
    description: 'Описание секции контактов',
    type: 'textarea' as const,
  },
  {
    key: 'footer.description',
    label: 'Описание в футере',
    description: 'Краткое описание компании в подвале сайта',
    type: 'textarea' as const,
  },
];

export function ContentEditor() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedContentKey, setSelectedContentKey] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: siteContent = [] } = useQuery<SiteContent[]>({
    queryKey: ['/api/site-content'],
  });

  const form = useForm<z.infer<typeof contentSchema>>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      key: '',
      contentRu: '',
      contentEn: '',
      backgroundType: 'none',
      backgroundColor: '#ffffff',
      backgroundImage: '',
      backgroundOpacity: '100',
      backgroundBlur: '0',
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: z.infer<typeof contentSchema>) => {
      const response = await apiRequest('POST', '/api/site-content', data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Контент обновлен" });
      queryClient.invalidateQueries({ queryKey: ['/api/site-content'] });
      form.reset();
      setIsDialogOpen(false);
      setSelectedContentKey('');
    },
    onError: () => {
      toast({ 
        title: "Ошибка", 
        description: "Не удалось обновить контент",
        variant: "destructive"
      });
    },
  });

  const handleEditContent = (contentKey: string) => {
    const existing = siteContent.find(content => content.key === contentKey);
    setSelectedContentKey(contentKey);
    
    form.reset({
      key: contentKey,
      contentRu: existing?.contentRu || '',
      contentEn: existing?.contentEn || '',
      backgroundType: (existing?.backgroundType as 'color' | 'image' | 'none') || 'none',
      backgroundColor: existing?.backgroundColor || '#ffffff',
      backgroundImage: existing?.backgroundImage || '',
      backgroundOpacity: existing?.backgroundOpacity || '100',
      backgroundBlur: existing?.backgroundBlur || '0',
    });

    setIsDialogOpen(true);
  };

  const onSubmit = (data: z.infer<typeof contentSchema>) => {
    updateMutation.mutate(data);
  };

  const getContentByKey = (key: string) => {
    return siteContent.find(content => content.key === key);
  };

  const selectedItem = contentKeys.find(item => item.key === selectedContentKey);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Редактор контента</h2>
        <p className="text-muted-foreground">Управление текстовым контентом сайта на разных языках</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contentKeys.map((item) => {
          const content = getContentByKey(item.key);
          return (
            <Card key={item.key} className="relative">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base">{item.label}</CardTitle>
                    <CardDescription className="text-sm mt-1">
                      {item.description}
                    </CardDescription>
                  </div>
                  {content ? (
                    <div className="w-2 h-2 bg-green-500 rounded-full ml-2 mt-1" title="Настроен" />
                  ) : (
                    <div className="w-2 h-2 bg-red-500 rounded-full ml-2 mt-1" title="Не настроен" />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {content && (
                  <div className="mb-3 p-2 bg-muted rounded text-xs">
                    <p className="line-clamp-2 text-muted-foreground">
                      {content.contentRu}
                    </p>
                  </div>
                )}
                <Button 
                  variant="outline" 
                  size="sm"
                  className="w-full"
                  onClick={() => handleEditContent(item.key)}
                  data-testid={`button-edit-content-${item.key}`}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Редактировать
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Edit className="w-5 h-5" />
              <span>{selectedItem?.label}</span>
            </DialogTitle>
            <DialogDescription>
              {selectedItem?.description}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <input type="hidden" {...form.register('key')} />
              
              <Tabs defaultValue="ru" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="ru" className="flex items-center space-x-2">
                    <Globe className="w-4 h-4" />
                    <span>Русский</span>
                  </TabsTrigger>
                  <TabsTrigger value="en" className="flex items-center space-x-2">
                    <Globe className="w-4 h-4" />
                    <span>English</span>
                  </TabsTrigger>
                  <TabsTrigger value="background" className="flex items-center space-x-2">
                    <Palette className="w-4 h-4" />
                    <span>Фон</span>
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="ru" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="contentRu"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Контент (Русский)</FormLabel>
                        <FormControl>
                          {selectedItem?.type === 'textarea' ? (
                            <Textarea 
                              rows={6} 
                              {...field} 
                              data-testid="textarea-content-ru"
                            />
                          ) : (
                            <Input 
                              {...field} 
                              data-testid="input-content-ru"
                            />
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>
                
                <TabsContent value="en" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="contentEn"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Content (English)</FormLabel>
                        <FormControl>
                          {selectedItem?.type === 'textarea' ? (
                            <Textarea 
                              rows={6} 
                              {...field} 
                              data-testid="textarea-content-en"
                            />
                          ) : (
                            <Input 
                              {...field} 
                              data-testid="input-content-en"
                            />
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>
                
                <TabsContent value="background" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="backgroundType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Тип фона</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-background-type">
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

                  {form.watch('backgroundType') === 'color' && (
                    <FormField
                      control={form.control}
                      name="backgroundColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Цвет фона</FormLabel>
                          <div className="flex gap-2 items-center">
                            <FormControl>
                              <Input type="color" {...field} className="w-20 h-10" data-testid="input-background-color" />
                            </FormControl>
                            <Input {...field} placeholder="#ffffff" className="flex-1" data-testid="input-background-color-hex" />
                          </div>
                          <FormDescription>Выберите цвет фона для секции</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch('backgroundType') === 'image' && (
                    <FormField
                      control={form.control}
                      name="backgroundImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>URL изображения</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="https://example.com/image.jpg" data-testid="input-background-image" />
                          </FormControl>
                          <FormDescription>Укажите URL изображения для фона</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch('backgroundType') !== 'none' && (
                    <>
                      <FormField
                        control={form.control}
                        name="backgroundOpacity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Прозрачность затемнения: {field.value}%</FormLabel>
                            <FormControl>
                              <Slider
                                min={0}
                                max={100}
                                step={5}
                                value={[parseInt(field.value || '100')]}
                                onValueChange={(vals) => field.onChange(vals[0].toString())}
                                data-testid="slider-background-opacity"
                              />
                            </FormControl>
                            <FormDescription>Регулируйте затемнение фона (0% - прозрачно, 100% - полностью)</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="backgroundBlur"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Размытие: {field.value}px</FormLabel>
                            <FormControl>
                              <Slider
                                min={0}
                                max={50}
                                step={2}
                                value={[parseInt(field.value || '0')]}
                                onValueChange={(vals) => field.onChange(vals[0].toString())}
                                data-testid="slider-background-blur"
                              />
                            </FormControl>
                            <FormDescription>Регулируйте размытие фона</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                </TabsContent>
              </Tabs>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsDialogOpen(false);
                    setSelectedContentKey('');
                    form.reset();
                  }}
                  data-testid="button-cancel-content"
                >
                  Отмена
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                  data-testid="button-save-content"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
