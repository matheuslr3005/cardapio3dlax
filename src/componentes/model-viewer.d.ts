import type { ModelViewerElement } from "@google/model-viewer";
import type { DetailedHTMLProps, HTMLAttributes, Ref } from "react";

type Elemento<E, Atributos> = DetailedHTMLProps<HTMLAttributes<E>, E> & Atributos & { ref?: Ref<E> };

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": Elemento<
        ModelViewerElement,
        {
          src?: string;
          "ios-src"?: string;
          alt?: string;
          ar?: boolean;
          "ar-modes"?: string;
          "ar-scale"?: "auto" | "fixed";
          "ar-placement"?: "floor" | "wall";
          "camera-controls"?: boolean;
          "camera-orbit"?: string;
          "min-camera-orbit"?: string;
          "max-camera-orbit"?: string;
          "field-of-view"?: string;
          "touch-action"?: string;
          "shadow-intensity"?: string;
          "shadow-softness"?: string;
          "environment-image"?: string;
          "tone-mapping"?: string;
          exposure?: string;
          "interaction-prompt"?: "auto" | "none";
          loading?: "auto" | "lazy" | "eager";
        }
      >;
      "extra-model": Elemento<HTMLElement, { src?: string; offset?: string; orientation?: string; background?: boolean }>;
    }
  }
}
