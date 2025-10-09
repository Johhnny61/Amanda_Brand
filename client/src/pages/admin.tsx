import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2, Settings, FileText, Database, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { CollectionForm } from "@/components/admin/collection-form";
import { TelegramSettings } from "@/components/admin/telegram-settings";
import { ContentEditor } from "@/components/admin/content-editor";
import { ChangeCredentials } from "@/components/admin/change-credentials";
import type { Collection, CatalogRequest, ContactRequest } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export default function Admin() {
  const { user, isLoading } = useAuth(true);
  const [, setLocation] = useLocation();
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [showCollectionForm, setShowCollectionForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ['/api/collections'],
  });

  const { data: catalogRequests = [] } = useQuery<CatalogRequest[]>({
    queryKey: ['/api/catalog-requests'],
  });

  const { data: contactRequests = [] } = useQuery<ContactRequest[]>({
    queryKey: ['/api/contact-requests'],
  });

  const deleteCollectionMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/collections/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete collection');
    },
    onSuccess: () => {
      toast({ title: "Коллекция удалена" });
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
    },
    onError: () => {
      toast({ 
        title: "Ошибка", 
        description: "Не удалось удалить коллекцию",
        variant: "destructive"
      });
    },
  });

  const handleEditCollection = (collection: Collection) => {
    setSelectedCollection(collection);
    setShowCollectionForm(true);
  };

  const handleDeleteCollection = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить эту коллекцию?')) {
      deleteCollectionMutation.mutate(id);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('POST', '/api/auth/logout', {});
      
      // Clear all cached data including auth
      queryClient.clear();
      
      toast({ title: "Вы вышли из системы" });
      setLocation('/login');
    } catch (error) {
      toast({ 
        title: "Ошибка", 
        description: "Не удалось выйти",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-muted-foreground">Загрузка...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-primary mb-2">Админ-панель Amanda Brand</h1>
            <p className="text-muted-foreground">Управление контентом и настройками сайта</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {user?.username}
            </span>
            <Button 
              variant="outline" 
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выход
            </Button>
          </div>
        </div>

        <Tabs defaultValue="collections" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="collections" data-testid="tab-collections">
              <Database className="w-4 h-4 mr-2" />
              Коллекции
            </TabsTrigger>
            <TabsTrigger value="requests" data-testid="tab-requests">
              <FileText className="w-4 h-4 mr-2" />
              Заявки
            </TabsTrigger>
            <TabsTrigger value="content" data-testid="tab-content">
              <Edit className="w-4 h-4 mr-2" />
              Контент
            </TabsTrigger>
            <TabsTrigger value="telegram" data-testid="tab-telegram">
              <Settings className="w-4 h-4 mr-2" />
              Telegram
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <Settings className="w-4 h-4 mr-2" />
              Аналитика
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">
              <Settings className="w-4 h-4 mr-2" />
              Настройки
            </TabsTrigger>
          </TabsList>

          <TabsContent value="collections" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Коллекции</h2>
              <Button 
                onClick={() => {
                  setSelectedCollection(null);
                  setShowCollectionForm(true);
                }}
                data-testid="button-add-collection"
              >
                <Plus className="w-4 h-4 mr-2" />
                Добавить коллекцию
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {collections.map((collection: Collection) => (
                <Card key={collection.id} data-testid={`card-collection-${collection.id}`}>
                  <CardHeader>
                    <CardTitle className="text-lg">{collection.name}</CardTitle>
                    <CardDescription>{collection.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {collection.images.length > 0 && (
                      <img 
                        src={collection.images[0]} 
                        alt={collection.name}
                        className="w-full h-32 object-cover rounded-lg mb-4"
                      />
                    )}
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleEditCollection(collection)}
                        data-testid={`button-edit-${collection.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Редактировать
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDeleteCollection(collection.id)}
                        data-testid={`button-delete-${collection.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Удалить
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {showCollectionForm && (
              <CollectionForm
                collection={selectedCollection}
                onClose={() => {
                  setShowCollectionForm(false);
                  setSelectedCollection(null);
                }}
              />
            )}
          </TabsContent>

          <TabsContent value="requests" className="space-y-6">
            <h2 className="text-2xl font-bold">Заявки</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Заявки на каталог ({catalogRequests.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {catalogRequests.slice(0, 10).map((request: CatalogRequest) => (
                    <div key={request.id} className="p-4 border rounded-lg" data-testid={`request-catalog-${request.id}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{request.name}</p>
                          <p className="text-sm text-muted-foreground">{request.phone}</p>
                          <p className="text-sm text-muted-foreground">{request.email}</p>
                          {request.message && (
                            <p className="text-sm mt-2">{request.message}</p>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(request.createdAt).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Контактные заявки ({contactRequests.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {contactRequests.slice(0, 10).map((request: ContactRequest) => (
                    <div key={request.id} className="p-4 border rounded-lg" data-testid={`request-contact-${request.id}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{request.name}</p>
                          <p className="text-sm text-muted-foreground">{request.phone}</p>
                          <p className="text-sm text-muted-foreground">{request.email}</p>
                          {request.message && (
                            <p className="text-sm mt-2">{request.message}</p>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(request.createdAt).toLocaleDateString('ru-RU')}
                        </p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="content">
            <ContentEditor />
          </TabsContent>

          <TabsContent value="telegram">
            <TelegramSettings />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <h2 className="text-2xl font-bold">Настройки аналитики</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Google Analytics 4</CardTitle>
                  <CardDescription>
                    Настройка Google Analytics для отслеживания посетителей
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Добавьте ваш Measurement ID в переменные окружения:
                  </p>
                  <code className="bg-muted p-2 rounded text-sm">
                    VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
                  </code>
                  <p className="text-xs text-muted-foreground mt-2">
                    Получите ID в Google Analytics → Администратор → Потоки данных
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Яндекс.Метрика</CardTitle>
                  <CardDescription>
                    Настройка Яндекс.Метрики для российского рынка
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Добавьте ваш номер счетчика в переменные окружения:
                  </p>
                  <code className="bg-muted p-2 rounded text-sm">
                    VITE_YM_COUNTER_ID=XXXXXXXX
                  </code>
                  <p className="text-xs text-muted-foreground mt-2">
                    Получите ID в Яндекс.Метрике при создании счетчика
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <h2 className="text-2xl font-bold">Настройки безопасности</h2>
            <div className="max-w-2xl">
              <ChangeCredentials currentUsername={user?.username} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
