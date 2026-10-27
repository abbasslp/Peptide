import { NgRuntime } from "./NgRuntime";

type Props = {
  html: string;
};

/** Renders exact mirrored markup + full client runtime for interactions. */
export function MirroredPage({ html }: Props) {
  return (
    <NgRuntime>
      <div
        className="nextgen-root flex min-h-screen flex-col bg-ng-ground font-ng-body text-ng-body text-ng-navy antialiased"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </NgRuntime>
  );
}
