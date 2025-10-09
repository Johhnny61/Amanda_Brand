import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Collection } from "@shared/schema";

const collectionSchema = z.object({
  name: z.string().min(1, "Название обязательно"),
  nameEn: z.string().min(1, "Название на английском обязательно"),
  description: z.string().min(1, "Описание обязательно"),
  descriptionEn: z.string().min(1, "Описание на английском обязательно"),
  images: z.array(z.string().url()).default([]),
});

interface CollectionFormProps {
  collection: Collection | null;
  onClose: () => void;
}

export function CollectionForm({ collection, onClose }: CollectionFormProps) {
  const [imageUrls, setImageUrls] = useState<string[]>(collection?.images || []);
  const [newImageUrl, setNewImageUrl] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof collectionSchema>>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: collection?.name || '',
      nameEn: collection?.nameEn || '',
      description: collection?.description || '',
      descriptionEn: collection?.descriptionEn || '',
      images: collection?.images || [],
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: z.infer<typeof collectionSchema>) => {
      const url = collection ? `/api/collections/${collection.id}` : '/api/collections';
      const method = collection ? 'PUT' : 'POST';
      const response = await apiRequest(method, url, { ...data, images: imageUrls });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: collection ? "Коллекция обновлена" : "Коллекция создана" });
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      onClose();
    },
    onError: () => {
      toast({ 
        title: "Ошибка", 
        description: "Не удалось сохранить коллекцию",
        variant: "destructive"
      });
    },
  });

  const addImageUrl = () => {
    if (newImageUrl && !imageUrls.includes(newImageUrl)) {
      setImageUrls([...imageUrls, newImageUrl]);
      setNewImageUrl('');
    }
  };

  const removeImageUrl = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };

  const onSubmit = (data: z.infer<typeof collectionSchema>) => {
    mutation.mutate({ ...data, images: imageUrls });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {collection ? 'Редактировать коллекцию' : 'Создать коллекцию'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Название (RU)</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-name-ru" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nameEn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Название (EN)</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-name-en" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Описание (RU)</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} data-testid="textarea-description-ru" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="descriptionEn"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Описание (EN)</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} data-testid="textarea-description-en" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Изображения</label>
                <div className="flex space-x-2 mt-2">
                  <Input 
                    placeholder="URL изображения" 
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    data-testid="input-image-url"
                  />
                  <Button type="button" onClick={addImageUrl} data-testid="button-add-image">
                    Добавить
                  </Button>
                </div>
              </div>

              {imageUrls.length > 0 && (
                <div className="space-y-2">
                  {imageUrls.map((url, index) => (
                    <div key={index} className="flex items-center space-x-2 p-2 border rounded">
                      <img src={url} alt={`Preview ${index}`} className="w-16 h-16 object-cover rounded" />
                      <Input value={url} readOnly className="flex-1" />
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => removeImageUrl(index)}
                        data-testid={`button-remove-image-${index}`}
                      >
                        Удалить
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={onClose} data-testid="button-cancel">
                Отмена
              </Button>
              <Button 
                type="submit" 
                disabled={mutation.isPending}
                data-testid="button-save-collection"
              >
                {mutation.isPending ? 'Сохранение...' : 'Сохранить'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
