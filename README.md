# Helios · Prior Authorization Pipeline

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

A reusable clinical operations dashboard template for exploring a simulated prior authorization workflow. No account, backend, or API keys are required.

**[Open the live demo](https://laluarifta.github.io/helios_prior_authorization_pipeline_clinical_operations/)**

## Website preview

[![Reference preview of the Helios Authorization Pipeline board, showing workflow columns, approval odds, and decisions](docs/images/pipeline-preview.png)](https://laluarifta.github.io/helios_prior_authorization_pipeline_clinical_operations/)

## What you can try

- Switch between Board, List, and Calendar. Filter or search the sample cases and open a case to inspect its details.
- Create, edit, or remove sample authorizations. Changes stay in your browser; use **Reset Demo Data** in the profile menu to restore the sample records.
- Explore the Dashboard, Cases, Payers, Documents, Denials, and Analytics views. Payer activity, documents, and approval odds are simulated.

> This is a frontend demo, not a clinical system. Do not enter real patient information or upload clinical documents.

## Run locally

Use Node.js 24 LTS.

```sh
npm ci
npm run dev
```

`npm test` builds the site and checks that it loads its assets from a GitHub Pages project path. Run `npm run preview` to open the built site locally. `dist/` is ready to upload to any static host.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Page shell, navigation, and dialogs |
| `src/main.js` | Workspace interactions and views |
| `src/data/` | Demo records and date utilities |
| `src/styles/` | Tailwind entry and dashboard styling |
| `src/assets/` | Artwork used by the app |
| `docs/images/` | Website preview for this README |
| `tests/` | Static hosting and deadline tests |
| `.github/workflows/pages.yml` | Build and deploy to GitHub Pages |

## Reuse this template

Choose **Use this template** on GitHub, then edit `src/data/demo.js` and `src/styles/` to customize the content and styling. To publish your copy, set **Settings → Pages → Source** to **GitHub Actions** and run **Deploy to GitHub Pages** or push to `main`. Update the demo URL in your copy of this README.
