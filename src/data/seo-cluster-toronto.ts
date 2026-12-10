/**
 * Toronto commercial SEO cluster for DRS Peptide.
 * Hub: home. Priority spokes shipped first: Retatrutide PDP + /shipping-toronto.
 */

export type ClusterPage = {
  path: string;
  primary: string;
  secondary: string[];
  intent: "transactional" | "commercial" | "informational";
  linksTo: string[];
};

export const TORONTO_CLUSTER = {
  market: "Toronto",
  language: "en-CA",
  hub: {
    path: "/",
    primary: "buy peptides toronto",
    secondary: [
      "peptides toronto",
      "peptide pens toronto",
      "buy peptides toronto ontario",
      "toronto peptide pens",
      "CAD peptides toronto",
      "buy peptide pens toronto",
    ],
  },
  pages: [
    {
      path: "/",
      primary: "buy peptides toronto",
      secondary: ["peptide catalogue toronto", "peptides with CAD pricing"],
      intent: "transactional",
      linksTo: ["/shop", "/product/retatrutide", "/shipping-toronto", "/faq", "/about"],
    },
    {
      path: "/product/retatrutide",
      primary: "retatrutide toronto",
      secondary: ["buy retatrutide toronto", "retatrutide pen", "retatrutide 30mg", "retatrutide 40mg"],
      intent: "transactional",
      linksTo: ["/", "/shop", "/shipping-toronto", "/product/aod-9604", "/product/tesamorelin"],
    },
    {
      path: "/shipping-toronto",
      primary: "peptide shipping toronto",
      secondary: [
        "cool shipping peptides toronto",
        "fedex peptide delivery toronto",
        "cold pack peptides toronto",
      ],
      intent: "commercial",
      linksTo: ["/", "/shop", "/product/retatrutide", "/legal/shipping-policy", "/faq"],
    },
    {
      path: "/shop",
      primary: "peptide shop toronto",
      secondary: ["peptide catalogue toronto", "buy peptide pens"],
      intent: "transactional",
      linksTo: ["/", "/shipping-toronto", "/product/retatrutide"],
    },
  ] satisfies ClusterPage[],
  /** Next wave after the first three pages index. */
  backlog: [
    { path: "/product/nad-plus", primary: "nad+ toronto" },
    { path: "/product/ghk-cu", primary: "ghk-cu toronto" },
    { path: "/product/tesamorelin", primary: "tesamorelin toronto" },
    { path: "/product/cjc-ipamorelin", primary: "cjc ipamorelin toronto" },
    { path: "/product/mots-c", primary: "mots-c toronto" },
    { path: "/product/glow", primary: "glow peptide toronto" },
  ],
} as const;
