import { Component, signal } from "@angular/core";
import { KitComponent } from "./kit";

@Component({
  selector: "app-root",
  imports: [KitComponent],
  template: `
    <button
      id="toggle-kit"
      class="ambar-button"
      data-variant="secondary"
      type="button"
      (click)="mounted.set(!mounted())"
    >
      {{ mounted() ? "Unmount kit" : "Mount kit" }}
    </button>
    @if (mounted()) {
      <app-kit />
    }
  `,
})
export class App {
  protected readonly mounted = signal(true);
}
