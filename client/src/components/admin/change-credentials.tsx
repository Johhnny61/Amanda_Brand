import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { KeyRound } from "lucide-react";

const changeCredentialsSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль"),
  newUsername: z.string().min(3, "Логин должен быть не менее 3 символов").optional().or(z.literal("")),
  newPassword: z.string().min(4, "Новый пароль должен быть не менее 4 символов").optional().or(z.literal("")),
  confirmPassword: z.string().optional().or(z.literal("")),
}).refine((data) => {
  if (data.newPassword && data.newPassword !== data.confirmPassword) {
    return false;
  }
  return true;
}, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

type ChangeCredentialsForm = z.infer<typeof changeCredentialsSchema>;

export function ChangeCredentials({ currentUsername }: { currentUsername?: string }) {
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<ChangeCredentialsForm>({
    resolver: zodResolver(changeCredentialsSchema),
    defaultValues: {
      currentPassword: "",
      newUsername: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changeCredentialsMutation = useMutation({
    mutationFn: async (data: ChangeCredentialsForm) => {
      return await apiRequest('PUT', '/api/auth/change-password', {
        currentPassword: data.currentPassword,
        newUsername: data.newUsername || undefined,
        newPassword: data.newPassword || undefined,
      });
    },
    onSuccess: (response: any) => {
      toast({ 
        title: "Данные успешно изменены",
        description: response.username ? `Новый логин: ${response.username}` : undefined
      });
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: "Ошибка", 
        description: error.message || "Не удалось изменить данные",
        variant: "destructive"
      });
    },
  });

  const onSubmit = (data: ChangeCredentialsForm) => {
    if (!data.newUsername && !data.newPassword) {
      toast({
        title: "Ничего не изменено",
        description: "Введите новый логин или пароль",
        variant: "destructive"
      });
      return;
    }
    changeCredentialsMutation.mutate(data);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="w-5 h-5" />
          Изменить данные для входа
        </CardTitle>
        <CardDescription>
          Измените логин или пароль для доступа в админ-панель
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="bg-muted p-4 rounded-lg mb-4">
              <p className="text-sm text-muted-foreground">
                Текущий логин: <span className="font-semibold text-foreground">{currentUsername}</span>
              </p>
            </div>

            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Текущий пароль *</FormLabel>
                  <FormControl>
                    <Input 
                      type="password" 
                      placeholder="Введите текущий пароль"
                      {...field} 
                      data-testid="input-current-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="newUsername"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Новый логин (необязательно)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Оставьте пустым, чтобы не менять"
                      {...field} 
                      data-testid="input-new-username"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Новый пароль (необязательно)</FormLabel>
                  <FormControl>
                    <Input 
                      type="password" 
                      placeholder="Оставьте пустым, чтобы не менять"
                      {...field} 
                      data-testid="input-new-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Подтвердите новый пароль</FormLabel>
                  <FormControl>
                    <Input 
                      type="password" 
                      placeholder="Повторите новый пароль"
                      {...field} 
                      data-testid="input-confirm-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              className="w-full"
              disabled={changeCredentialsMutation.isPending}
              data-testid="button-change-credentials"
            >
              {changeCredentialsMutation.isPending ? "Сохранение..." : "Изменить данные"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
