import { client } from "./rpc";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
  useQuery,
} from "@tanstack/react-query";
import { FailedToFetchUserError } from "@/components/logged-provider";
import { toast } from "sonner";

// Interfaces para as respostas das tools
interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

interface TodoResponse {
  todo: Todo;
}

interface DeleteTodoResponse {
  todo: Todo;
}

/**
 * This hook will throw an error if the user is not logged in.
 * You can safely use it inside routes that are not protected by the `LoggedProvider`.
 */
export const useUser = () => {
  return useSuspenseQuery({
    queryKey: ["user"],
    queryFn: () =>
      client.GET_USER({}, {
        handleResponse: (res: Response) => {
          if (res.status === 401) {
            throw new FailedToFetchUserError(
              "Failed to fetch user",
              globalThis.location.href,
            );
          }

          return res.json();
        },
      }),
    retry: false,
  });
};

/**
 * This hook will return null if the user is not logged in.
 * You can safely use it inside routes that are not protected by the `LoggedProvider`.
 * Good for pages that are public, for example.
 */
export const useOptionalUser = () => {
  return useSuspenseQuery({
    queryKey: ["user"],
    queryFn: () =>
      client.GET_USER({}, {
        handleResponse: async (res: Response) => {
          if (res.status === 401) {
            return null;
          }
          return res.json();
        },
      }),
    retry: false,
  });
};

/**
 * Example hooks from the template
 */

export const useListTodos = () => {
  return useSuspenseQuery({
    queryKey: ["todos"],
    queryFn: () => client.LIST_TODOS({}),
  });
};

export const useGenerateTodoWithAI = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => client.GENERATE_TODO_WITH_AI({}),
    onSuccess: (data: TodoResponse) => {
      queryClient.setQueryData(["todos"], (old: any) => {
        if (!old?.todos) return old;
        return {
          ...old,
          todos: [...old.todos, data.todo],
        };
      });
    },
  });
};

export const useToggleTodo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      client.TOGGLE_TODO({ id }, {
        handleResponse: (res: Response) => {
          if (res.status === 401) {
            toast.error("You need to be logged in to toggle todos");
            throw new Error("Unauthorized to toggle TODO");
          }
          return res.json();
        },
      }),
    onSuccess: (data: TodoResponse) => {
      // Update the todos list with the updated todo
      queryClient.setQueryData(["todos"], (old: any) => {
        if (!old?.todos) return old;
        return {
          ...old,
          todos: old.todos.map((todo: any) =>
            todo.id === data.todo.id ? data.todo : todo
          ),
        };
      });
    },
  });
};

export const useDeleteTodo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      client.DELETE_TODO({ id }, {
        handleResponse: (res: Response) => {
          if (res.status === 401) {
            toast.error("You need to be logged in to delete todos");
            throw new Error("Unauthorized to delete TODO");
          }
          return res.json();
        },
      }),
    onSuccess: (data: DeleteTodoResponse) => {
      // Remove the deleted todo from the list
      queryClient.setQueryData(["todos"], (old: any) => {
        if (!old?.todos) return old;
        return {
          ...old,
          todos: old.todos.filter((todo: any) => todo.id !== data.todo.id),
        };
      });
    },
  });
};

/**
 * Hooks para ferramentas de feriados
 */

export const useIsBankHoliday = () => {
  return useMutation({
    mutationFn: (date: string) => client.IS_BANK_HOLIDAY({ date }),
  });
};

export const useBankHolidayDate = () => {
  return useMutation({
    mutationFn: (params: { year: number; holidayName: string }) => 
      client.BANK_HOLIDAY_DATE(params),
  });
};

// Hook para buscar todos os feriados de um ano específico
export const useGetAllHolidaysForYear = (year: number) => {
  return useQuery({
    queryKey: ["holidays", year],
    queryFn: async () => {
      console.log(`🎯 Hook useGetAllHolidaysForYear chamado para ano ${year}`);
      
      try {
        // Chamar a tool real
        const result = await client.GET_ALL_HOLIDAYS_FOR_YEAR({ year });
        console.log(`📊 Resultado da tool para ${year}:`, result);
        
        return result;
      } catch (error) {
        console.error(`❌ Erro ao chamar tool para ano ${year}:`, error);
        throw error;
      }
    },
    enabled: !!year && year >= 2000 && year <= 2099,
    staleTime: 0, // Sempre buscar dados frescos
    refetchOnWindowFocus: true, // Refetch quando a janela ganhar foco
    retry: 3, // Tentar 3 vezes em caso de erro
  });
};
