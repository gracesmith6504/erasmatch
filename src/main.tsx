import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
/**
 * Application entry point.
 * PostHog is initialised via the script tag in index.html.
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </HelmetProvider>
);
