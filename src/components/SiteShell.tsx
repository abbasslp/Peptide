"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

function activateMotions(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-motion]").forEach((el) => {
    el.setAttribute("data-motion", "running");
  });
  root.querySelectorAll<HTMLElement>("[data-motion-active]").forEach((el) => {
    el.setAttribute("data-motion-active", "true");
  });
}

function wireDosageToggles(root: ParentNode) {
  root
    .querySelectorAll<HTMLElement>(
      "[class*='product-card'], [class*='buy-panel'], [class*='Best'], section",
    )
    .forEach((card) => {
      const buttons = [...card.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")];
      if (buttons.length < 2) return;
      const chips = buttons.filter((b) => {
        const t = (b.textContent || "").replace(/\s+/g, " ").trim();
        return t.length <= 12 && /\d/.test(t);
      });
      if (chips.length < 2) return;
      chips.forEach((chip) => {
        if (chip.dataset.ngWired) return;
        chip.dataset.ngWired = "1";
        chip.addEventListener("click", (e) => {
          e.preventDefault();
          chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
          chip.setAttribute("aria-pressed", "true");
        });
      });
    });
}

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  try {
    if (!dialog.open) dialog.showModal();
  } catch {
    dialog.setAttribute("open", "");
  }
}

function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  try {
    dialog.close();
  } catch {
    dialog.removeAttribute("open");
  }
}

function wireDrawers(root: ParentNode) {
  const navDialog = root.querySelector<HTMLDialogElement>(
    "dialog.nextgen-mobile-menu-module__IkMwlW__panel, dialog[aria-label='Navigation']",
  );
  const cartDialog = root.querySelector<HTMLDialogElement>(
    "dialog.mini-cart-module__4Rmnma__panel, dialog[aria-label='Research cart']",
  );
  const menuBtn = root.querySelector<HTMLButtonElement>(
    "button.nextgen-header-module__TnC32G__menuTrigger, button[aria-label='Open navigation']",
  );

  if (menuBtn && !menuBtn.dataset.ngWired) {
    menuBtn.dataset.ngWired = "1";
    menuBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openDialog(navDialog);
      menuBtn.setAttribute("aria-expanded", "true");
    });
  }

  root
    .querySelectorAll<HTMLElement>(
      "a[href='/cart'], button[aria-label*='cart' i], a[aria-label*='Cart' i]",
    )
    .forEach((el) => {
      if (el.dataset.ngWired) return;
      el.dataset.ngWired = "1";
      el.addEventListener("click", (e) => {
        if (!cartDialog) return;
        e.preventDefault();
        openDialog(cartDialog);
      });
    });

  root
    .querySelectorAll<HTMLButtonElement>(
      "button[aria-label*='Quick view' i], button[aria-haspopup='dialog']",
    )
    .forEach((btn) => {
      if (btn.dataset.ngWired) return;
      btn.dataset.ngWired = "1";
      btn.addEventListener("click", (e) => {
        const card = btn.closest("[class*='product-card']");
        const dialog =
          (card?.querySelector("dialog") as HTMLDialogElement | null) ||
          (btn.getAttribute("aria-controls")
            ? (document.getElementById(
                btn.getAttribute("aria-controls")!,
              ) as HTMLDialogElement | null)
            : null);
        if (!dialog) return;
        e.preventDefault();
        openDialog(dialog);
      });
    });

  root.querySelectorAll<HTMLDialogElement>("dialog").forEach((dialog) => {
    dialog.querySelectorAll<HTMLButtonElement>("button").forEach((btn) => {
      const label = (btn.getAttribute("aria-label") || btn.textContent || "").toLowerCase();
      if (!label.includes("close") && !btn.className.includes("close")) return;
      if (btn.dataset.ngCloseWired) return;
      btn.dataset.ngCloseWired = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        closeDialog(dialog);
        if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
      });
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeDialog(dialog);
    });
  });
}

function wireAccordions(root: ParentNode) {
  root.querySelectorAll<HTMLButtonElement>("button[aria-expanded]").forEach((btn) => {
    if (btn.dataset.ngWired) return;
    btn.dataset.ngWired = "1";
    btn.addEventListener("click", (e) => {
      if (btn.className.includes("menuTrigger")) return;
      if ((btn.textContent || "").length <= 12 && /\d/.test(btn.textContent || "")) return;
      e.preventDefault();
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      const panelId = btn.getAttribute("aria-controls");
      if (panelId) {
        const panel = document.getElementById(panelId);
        if (panel) {
          panel.hidden = open;
          panel.style.display = open ? "none" : "";
        }
      }
      const next = btn.parentElement?.nextElementSibling as HTMLElement | null;
      if (next && (next.getAttribute("role") === "region" || next.hasAttribute("hidden"))) {
        next.hidden = open;
      }
    });
  });
}

/** Motions, dosage chips, drawers, accordions + client navigation. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const root = document.querySelector(".nextgen-root");
    if (!root) return;

    activateMotions(root);
    wireDosageToggles(root);
    wireDrawers(root);
    wireAccordions(root);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#") ||
        href.startsWith("javascript:")
      ) {
        return;
      }
      if (anchor.target === "_blank" || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      router.push(href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);

  return <>{children}</>;
}
