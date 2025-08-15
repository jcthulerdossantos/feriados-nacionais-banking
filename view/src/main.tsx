import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "./components/ui/sonner";

import "./styles.css";

// Import routes
import { rootRoute } from "./routes/root";
import { feriadosRoute } from "./routes/feriados";

// Create the route tree - feriados como rota padrão
const routeTree = rootRoute.addChildren([
  feriadosRoute(rootRoute),
]);

// Create the router instance
const router = createRouter({ 
  routeTree,
  defaultPreload: 'intent',
  // Configurar rota padrão
  defaultPreloadStaleTime: 0,
});

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Create a client
const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
