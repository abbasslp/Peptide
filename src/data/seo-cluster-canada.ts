/**
 * Canada commercial SEO cluster for DRS Peptide.
 * Hub: home. Priority spokes shipped first: Retatrutide PDP + /shipping-canada.
 */

export type ClusterPage = {
  path: string;
  primary: string;
  secondary: string[];
  intent: "transactional" | "commercial" | "informational";
  linksTo: string[];
};

export const CANADA_CLUSTER = {
  market: "Canada",
  language: "en-CA",
  hub: {
    path: "/",
    primary: "buy peptides canada",
    secondary: [
      "peptides canada",
      "peptide pens canada",
      "CAD peptides",
      "buy peptide pens canada",
    ],
  },
  pages: [
    {
      path: "/",
      primary: "buy peptides canada",
      secondary: ["peptide catalogue canada", "peptides with CAD pricing"],
      intent: "transactional",
      linksTo: ["/shop", "/product/retatrutide", "/shipping-canada", "/faq", "/about"],
    },
    {
      path: "/product/retatrutide",
      primary: "retatrutide canada",
      secondary: ["buy retatrutide canada", "retatrutide pen", "retatrutide 30mg", "retatrutide 40mg"],
      intent: "transactional",
      linksTo: ["/", "/shop", "/shipping-canada", "/product/aod-9604", "/product/tesamorelin"],
    },
    {
      path: "/shipping-canada",
      primary: "peptide shipping canada",
      secondary: [
        "cool shipping peptides canada",
        "fedex peptide delivery canada",
        "cold pack peptides canada",
      ],
      intent: "commercial",
      linksTo: ["/", "/shop", "/product/retatrutide", "/legal/shipping-policy", "/faq"],
    },
    {
      path: "/shop",
      primary: "peptide shop canada",
      secondary: ["peptide catalogue canada", "buy peptide pens"],
      intent: "transactional",
      linksTo: ["/", "/shipping-canada", "/product/retatrutide"],
    },
  ] satisfies ClusterPage[],
  /** Next wave after the first three pages index. */
  backlog: [
    { path: "/product/nad-plus", primary: "nad+ canada" },
    { path: "/product/ghk-cu", primary: "ghk-cu canada" },
    { path: "/product/tesamorelin", primary: "tesamorelin canada" },
    { path: "/product/cjc-ipamorelin", primary: "cjc ipamorelin canada" },
    { path: "/product/mots-c", primary: "mots-c canada" },
    { path: "/product/glow", primary: "glow peptide canada" },
  ],
} as const;
