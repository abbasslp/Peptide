import { NgRuntime } from "./NgRuntime";

type Props = {
  html: string;
};

/**
 * Renders exact mirrored markup + full client runtime for interactions.
 * suppressHydrationWarning: browser extensions (and the runtime itself) touch this
 * static markup before React compares it; React never re-renders it anyway.
 */
export function MirroredPage({ html }: Props) {
  return (
    <NgRuntime>
      <div
        className="nextgen-root flex min-h-screen flex-col bg-ng-ground font-ng-body text-ng-body text-ng-navy antialiased"
        dangerouslySetInnerHTML={{ __html: html }}
        suppressHydrationWarning
      />
    </NgRuntime>
  );
}
