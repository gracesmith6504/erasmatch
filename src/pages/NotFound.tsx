import { Button } from "@/components/ui/button";
import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { SEO } from "@/components/SEO";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center bg-background">
      <SEO
        title="Page Not Found | ErasMatch"
        description="The page you're looking for doesn't exist. Head back to ErasMatch to find Erasmus students in your city."
        path="/404"
        noIndex={true}
      />
      <div className="relative w-full overflow-hidden bg-[#F6C945] px-5 py-20 text-center text-[#19202C]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#FF6B57]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-white/30" />
        <div className="relative mx-auto max-w-xl">
          <p className="font-display text-7xl font-extrabold tracking-[-0.04em]">404</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] [text-wrap:balance] sm:text-4xl">This page got lost on the way.</h1>
          <p className="mt-3 text-lg text-[#19202C]/85">The link may be old or typed wrong.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild className="h-12 rounded-full bg-[#19202C] px-6 text-base font-bold text-white hover:bg-[#19202C]/90">
              <Link to="/">Go home</Link>
            </Button>
            <Button asChild variant="outline" className="h-12 rounded-full border-2 border-[#19202C] bg-transparent px-6 text-base font-bold text-[#19202C] hover:bg-[#19202C]/10 hover:text-[#19202C]">
              <Link to="/students">Find students</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
