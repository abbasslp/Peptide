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

- Certificate PDF links open the original host when local files are missing
- Product vial images under `/assets/nextgen/` are reference art; replace with Dr Peptide photography when ready
- Layout/CSS still follows the mirrored visual system — treat as temporary scaffolding, not a publishable clone of another brand’s IP
