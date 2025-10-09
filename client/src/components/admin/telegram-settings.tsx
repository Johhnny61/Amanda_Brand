import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { AlertCircle, MessageSquare, Settings } from 'lucide-react';

const telegramSettingsSchema = z.object({
  botToken: z.string().min(1, "Bot Token обязателен"),
  chatId: z.string().min(1, "Chat ID обязателен"),
  isActive: z.boolean().default(true),
});

interface TelegramSettingsData {
  id?: string;
  botToken?: string;
  chatId: string;
  isActive: boolean;
  hasBotToken?: boolean;
}

export function TelegramSettings() {
  const [testingBot, setTestingBot] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings } = useQuery<TelegramSettingsData | null>({
    queryKey: ['/api/telegram-settings'],
  });

  const form = useForm<z.infer<typeof telegramSettingsSchema>>({
    resolver: zodResolver(telegramSettingsSchema),
    defaultValues: {
      botToken: '',
      chatId: settings?.chatId || '',
      isActive: settings?.isActive ?? true,
    },
  });

  // Reset form when settings change
  useState(() => {
    if (settings) {
      form.reset({
        botToken: '',
        chatId: settings.chatId,
        isActive: settings.isActive,
      });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: z.infer<typeof telegramSettingsSchema>) => {
      const response = await apiRequest('POST', '/api/telegram-settings', data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Настройки Telegram обновлены" });
      queryClient.invalidateQueries({ queryKey: ['/api/telegram-settings'] });
      form.reset();
    },
    onError: () => {
      toast({ 
        title: "Ошибка", 
        description: "Не удалось обновить настройки Telegram",
        variant: "destructive"
      });
    },
  });

  const testBotMutation = useMutation({
    mutationFn: async () => {
      const formData = form.getValues();
      // Test the bot by sending a test message
      const testResponse = await fetch(`https://api.telegram.org/bot${formData.botToken}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: formData.chatId,
          text: '🤖 Тестовое сообщение от Amanda Premium\n\nБот успешно настроен и готов к работе!',
        }),
      });
      
      if (!testResponse.ok) {
        throw new Error('Не удалось отправить тестовое сообщение');
      }
      
      return testResponse.json();
    },
    onSuccess: () => {
      toast({ title: "Тест успешен", description: "Бот работает корректно!" });
      setTestingBot(false);
    },
    onError: () => {
      toast({ 
        title: "Ошибка теста", 
        description: "Проверьте правильность Bot Token и Chat ID",
        variant: "destructive"
      });
      setTestingBot(false);
    },
  });

  const onSubmit = (data: z.infer<typeof telegramSettingsSchema>) => {
    updateMutation.mutate(data);
  };

  const handleTestBot = () => {
    setTestingBot(true);
    testBotMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Настройки Telegram</h2>
        <p className="text-muted-foreground">Настройка бота для автоматической отправки заявок в Telegram группу</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="w-5 h-5" />
              <span>Настройки бота</span>
            </CardTitle>
            <CardDescription>
              Настройте Telegram бота для получения уведомлений о новых заявках
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="botToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bot Token</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder={settings?.hasBotToken ? "••••••••••••••••••••••••••••" : "123456789:ABCdefGhIJKlmNoPQRsTuVwXyZ"}
                          {...field} 
                          data-testid="input-bot-token"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="chatId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chat ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="-1001234567890" 
                          {...field} 
                          data-testid="input-chat-id"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Активировать бота</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Включить отправку уведомлений в Telegram
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-bot-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex space-x-2">
                  <Button 
                    type="submit" 
                    disabled={updateMutation.isPending}
                    data-testid="button-save-telegram"
                  >
                    {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
                  </Button>
                  
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={handleTestBot}
                    disabled={testingBot || !form.watch('botToken') || !form.watch('chatId')}
                    data-testid="button-test-bot"
                  >
                    {testingBot ? 'Тестирование...' : 'Тест бота'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5" />
                <span>Статус</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${settings?.isActive ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  <span className="text-sm">
                    Бот {settings?.isActive ? 'активен' : 'неактивен'}
                  </span>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${settings?.hasBotToken ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm">
                    Bot Token {settings?.hasBotToken ? 'настроен' : 'не настроен'}
                  </span>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${settings?.chatId ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-sm">
                    Chat ID {settings?.chatId ? 'настроен' : 'не настроен'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5" />
                <span>Инструкция</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm mb-2">1. Создайте бота</h4>
                <p className="text-sm text-muted-foreground">
                  Напишите @BotFather в Telegram и создайте нового бота командой /newbot
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">2. Получите Bot Token</h4>
                <p className="text-sm text-muted-foreground">
                  BotFather выдаст вам токен вида 123456789:ABCdefGhIJKlmNoPQRsTuVwXyZ
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">3. Добавьте бота в группу</h4>
                <p className="text-sm text-muted-foreground">
                  Создайте группу и добавьте туда вашего бота с правами администратора
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">4. Получите Chat ID</h4>
                <p className="text-sm text-muted-foreground">
                  Напишите что-либо в группу, затем перейдите по ссылке: 
                  <br />
                  <code className="text-xs bg-muted p-1 rounded">
                    https://api.telegram.org/bot[BOT_TOKEN]/getUpdates
                  </code>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
