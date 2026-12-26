# Portfolio

Source for **[vyshak1736.github.io/portfolio](https://vyshak1736.github.io/portfolio/)**, plus Webhook Ledger, a runnable Django project.

| Path | Contents |
| --- | --- |
| `docs/` | The website: plain HTML, CSS and JavaScript, served by GitHub Pages |
| `docs/projects/` | One case study per project |
| `docs/system-design.html` | Interactive reference architecture diagrams |
| [`projects/webhook-ledger/`](projects/webhook-ledger/README.md) | Signed payment webhooks with a durable inbox, retries and single ledger writes |
| `profile/README.md` | GitHub profile README |

## Run the site

```bash
python3 -m http.server --directory docs 8000
```

Open http://localhost:8000. There is no build step.

The system diagram on the home page (`docs/assets/home.js`) is a reference design, not a live system. The project demos (`docs/assets/demos.js`) run in the browser and call no server: Webhook Ledger models its own rules with made-up payments, FuelRoute replays a saved API response, and Voice CRM replays the extractor's output for its bundled test sentences.

## Contact

[LinkedIn](https://www.linkedin.com/in/s-vishak/) | [vishak1736@gmail.com](mailto:vishak1736@gmail.com)
