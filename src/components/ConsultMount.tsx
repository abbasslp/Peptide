"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ConsultForm } from "./ConsultForm";

/**
 * Hydrates the mirrored home placeholder `#drs-consult-root` with the React form.
 */
export function ConsultMount() {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setTarget(document.getElementById("drs-consult-root"));
  }, []);

  if (!target) return null;
  return createPortal(<ConsultForm />, target);
}
