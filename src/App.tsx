/**
 * Root application component.
 * Sets up global providers: React Query, tooltips, toasts, auth, and data.
 */
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/layout/Layout";
import AppRoutes from "./components/routing/AppRoutes";
import { AuthProvider } from "./contexts/auth";
import { Analytics } from "@vercel/analytics/react";
import { Helmet } from "react-helmet-async";
import CookieConsent from "./components/CookieConsent";


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60000,
      gcTime: 300000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Analytics />
          <Toaster />
          <Sonner position="top-center" />
          <AuthProvider>
            <Layout>
              {/* Default for pages without their own <SEO>: signed-in pages stay out of
                  search. Public pages set "index, follow" in <SEO>, which wins. */}
              <Helmet>
                <meta name="robots" content="noindex, nofollow" />
              </Helmet>
              <AppRoutes />
            </Layout>
            <CookieConsent />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
