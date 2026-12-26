# VintageVault

A no-dependency, responsive prototype for a classic-car valuation experience.

## Run locally

Open `index.html` in a browser. The app uses plain HTML, CSS, and JavaScript; no build step or package installation is required.

## What this prototype does

- Lets you select a supported marque/model and enter year, mileage, condition, transmission, and originality details.
- Updates an indicative USD value, range, confidence label, and illustrative trend visualization as inputs change.
- Shows an original blueprint-style car illustration; it is not an OEM factory drawing.
- Works at desktop and mobile widths.

## Valuation limitations

The estimate is a transparent rule-based demonstration using illustrative reference values embedded in `app.js`. These values are not verified auction results, and the trend chart is generated sample data, not a live market feed. This is not a trained ML model, professional appraisal, or offer to buy. A production system would need licensed/verified sale records, normalization for market and provenance, and out-of-sample model evaluation.
