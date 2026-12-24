# ALTC website

Static website. No dependency installation or build step is required to run the repository's source checks.

## Run the site locally

From the repository root, serve the files with Python 3:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in a browser. External fonts, scripts, and media may depend on network availability.

## Run the checks

Use Node.js 22 or newer:

```sh
node --test tests/*.test.cjs
```

The GitHub Actions workflow runs these checks for pull requests and changes to the default branch. These are source and behavior regression checks, not a substitute for visual, accessibility, or cross-browser testing.

## Browser smoke tests

Chromium runs against a loopback static server at desktop and mobile widths. The exact Bootstrap version declared by the site is served from a local test-only dependency; all other external requests are blocked. No enquiry is submitted and no customer data is transmitted.

On a Unix-like system with Python 3.12 and Node.js:

```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
npm install --prefix /tmp/altc-browser-deps --no-save --ignore-scripts bootstrap@5.3.0
BROWSER_DEPS=/tmp/altc-browser-deps python tests/browser_smoke.py
```

The browser workflow checks localized navigation, the project gallery, the landing-page profile link and contact form structure. Client-side review is still required for production redesign and content approval.
