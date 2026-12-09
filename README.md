# Dr Peptide (ngpeptide-next)

Next.js storefront for **Dr Peptide** — peptides in Canada, priced in CAD, checkout on WhatsApp.

## Run

```bash
npm install
npm run dev
# http://localhost:3000 (or the port Next prints)
```

## Brand & checkout

- Site config: `src/lib/site.ts` (WhatsApp number, CAD formatting, contacts)
- Basket lives in `localStorage` (`ngpeptide-cart-v1`)
- Mini-cart drawer and `/cart` both offer **Checkout on WhatsApp**
- Catalogue HTML was rebranded from a visual reference; re-run carefully:

```bash
python3 scripts/rebrand-drpeptide.py   # converts USD→CAD again if re-run on fresh mirror only
```

Do **not** re-run the rebrand script on already-converted content (prices would be multiplied twice).

## Notes

- The `/coa` route currently redirects to the homepage
- Product vial images under `/assets/nextgen/` are reference art; replace with Dr Peptide photography when ready
- Layout/CSS still follows the mirrored visual system — treat as temporary scaffolding, not a publishable clone of another brand’s IP

## Catalogue availability and release checklist

- `src/lib/order-availability.ts` defaults each country/product pair to browse-only.
  No authorization records are included in this branch. Before enabling a product,
  confirm its market-specific authorization and legal dispensing route, and record
  their references and validity in that file. Keep ordering paused if uncertain.
- There is no order-processing API in this repo. The public website can suppress
  its order handoffs, but staff must also refuse unsupported orders received
  independently in WhatsApp. If an order API is introduced, validate the
  actual shipping destination and authorization on that server.
- Only restore testimonials after confirming source and permission to publish.
  Confirm the actual deployment project, preview URL and production branch
  with the owner before merging this branch. The repo contains Vercel
  configuration but does not prove which branch publishes to the live domain.
