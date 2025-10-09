import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";

type User = {
  id: string;
  username: string;
  role: string;
};

export function useAuth(requireAuth: boolean = true) {
  const [, setLocation] = useLocation();

  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ['/api/auth/me'],
    retry: false,
  });

  useEffect(() => {
    if (requireAuth && !isLoading && (error || !user)) {
      setLocation("/login");
    }
  }, [requireAuth, isLoading, error, user, setLocation]);

  return { user, isLoading, isAuthenticated: !!user };
}
