export {};

declare global {
  interface Window {
    posthog?: {
      identify: (id: string, properties?: Record<string, any>) => void;
      reset: () => void;
      opt_out_capturing?: () => void;
      opt_in_capturing?: () => void;
      capture: (event: string, properties?: Record<string, any>) => void;
    };
  }
}
