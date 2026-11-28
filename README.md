# Fisher Theatre work-order intake

- `index.html` – public staff form (https://kcinyar.github.io/). Posts each report to a ntfy.sh topic, which pushes it to Nicholas's phone (plus an email copy).
- `admin.html` – Nicholas's work-order list. Needs the private admin link (key in the URL fragment, never sent to any server).
- `scripts/archive.js` + `.github/workflows/archive.yml` – every ~10 min, copies new reports/photos from ntfy.sh into `data/`, **encrypted with Nicholas's public key**, and copies admin actions (already encrypted). Files in `data/` are unreadable without the admin key.
