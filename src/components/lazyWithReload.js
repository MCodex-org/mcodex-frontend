import { lazy } from "react";
import { LoadFailure } from "./ui/loading";

// An open tab may point at chunks from a previous deployment.
// Keep the rest of the page usable and never reload a draft automatically.
export function lazyWithReload(load) {
  return lazy(() => load().catch(error => {
    console.error("Failed to load a component", error);
    return { default: LoadFailure };
  }));
}
