import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Save, Edit, Globe, FileText } from 'lucide-react';
import type { SiteContent } from '@shared/schema';

const contentSchema = z.object({
  key: z.string().min(1, "Ключ обязателен"),
  contentRu: z.string().min(1, "Контент на русском обязателен"),
  contentEn: z.string().min(1, "Контент на английском обязателен"),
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
    });
  };

  const onSubmit = (data: z.infer<typeof contentSchema>) => {
    updateMutation.mutate(data);
  };

  const getContentByKey = (key: string) => {
    return siteContent.find(content => content.key === key);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Редактор контента</h2>
        <p className="text-muted-foreground">Управление текстовым контентом сайта на разных языках</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Content List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Контент</span>
              </CardTitle>
              <CardDescription>
                Выберите элемент для редактирования
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {contentKeys.map((item) => {
                  const content = getContentByKey(item.key);
                  return (
                    <div
                      key={item.key}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedContentKey === item.key ? 'border-primary bg-primary/5' : 'hover:border-border'
                      }`}
                      onClick={() => handleEditContent(item.key)}
                      data-testid={`content-item-${item.key}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{item.label}</h4>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          {content ? (
                            <div className="w-2 h-2 bg-green-500 rounded-full" title="Настроен" />
                          ) : (
                            <div className="w-2 h-2 bg-red-500 rounded-full" title="Не настроен" />
                          )}
                          <Edit className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Editor */}
        <div className="lg:col-span-2">
          {selectedContentKey ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Edit className="w-5 h-5" />
                  <span>
                    {contentKeys.find(item => item.key === selectedContentKey)?.label}
                  </span>
                </CardTitle>
                <CardDescription>
                  {contentKeys.find(item => item.key === selectedContentKey)?.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <input type="hidden" {...form.register('key')} />
                    
                    <Tabs defaultValue="ru" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="ru" className="flex items-center space-x-2">
                          <Globe className="w-4 h-4" />
                          <span>Русский</span>
                        </TabsTrigger>
                        <TabsTrigger value="en" className="flex items-center space-x-2">
                          <Globe className="w-4 h-4" />
                          <span>English</span>
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="ru" className="space-y-4">
                        <FormField
                          control={form.control}
                          name="contentRu"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Контент (Русский)</FormLabel>
                              <FormControl>
                                {contentKeys.find(item => item.key === selectedContentKey)?.type === 'textarea' ? (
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
                      
                      <TabsContent value="en" className="space-y-4">
                        <FormField
                          control={form.control}
                          name="contentEn"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Content (English)</FormLabel>
                              <FormControl>
                                {contentKeys.find(item => item.key === selectedContentKey)?.type === 'textarea' ? (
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
                    </Tabs>

                    <div className="flex justify-end space-x-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => {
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
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-64">
                <div className="text-center">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Выберите элемент контента для редактирования
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
