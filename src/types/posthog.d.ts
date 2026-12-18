export {};

declare global {
  interface Window {
    posthog?: {
      identify: (id: string, properties?: Record<string, any>) => void;
      reset: () => void;
      opt_out_capturing?: () => void;
      opt_in_capturing?: () => void;
      stopSessionRecording?: () => void;
      set_config?: (config: Record<string, unknown>) => void;
      capture: (event: string, properties?: Record<string, any>) => void;
    };
  }
}
