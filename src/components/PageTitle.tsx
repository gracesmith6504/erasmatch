import { Helmet } from "react-helmet-async";

/** Sets the browser-tab title for logged-in pages that don't need full SEO tags. */
export const PageTitle = ({ title }: { title: string }) => (
  <Helmet>
    <title>{title}</title>
  </Helmet>
);
