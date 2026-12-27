// React 19 DOM types lack the dialog command attributes until they are standard in @types/react.
import "react";

declare module "react" {
  interface ButtonHTMLAttributes<T> {
    command?: string;
    commandfor?: string;
  }
  interface DialogHTMLAttributes<T> {
    closedby?: string;
  }
}
