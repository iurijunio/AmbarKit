export interface ToastAction {
  label: string;
  onClick?: () => void;
}

export interface ToastOptions {
  variant?: "neutral" | "success" | "danger";
  title?: string;
  action?: ToastAction;
  /**
   * Auto-close delay in milliseconds. Only a finite number above 0 is accepted; anything else uses 5000.
   * Ignored by danger toasts and toasts with an action.
   */
  duration?: number;
  /** Accessible name for the close button; defaults to "Close". */
  closeLabel?: string;
  /** Accessible name for the toast region; defaults to "Notifications". */
  regionLabel?: string;
}

export declare function toast(message: string, options?: ToastOptions): () => void;
