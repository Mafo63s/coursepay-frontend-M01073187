# Coursepay Frontend (M01073187)

CDN Vue.js 3 single-page frontend for the **Coursepay** London after-school enrichment platform (CST3144 Full Stack Development).

## Live Deployment
- **GitHub Pages URL**: `https://mafo63s.github.io/coursepay-frontend-M01073187/`
- **Backend REST API**: `https://coursepay-backend-m01073187.onrender.com`

## 3-File Structure
- `index.html` — Semantic HTML5 shell loading Vue.js 3 via CDN, Font Awesome 6 icons, and Google Fonts (`Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`).
- `style.css` — Warm editorial stylesheet (`#FAF8F5` linen canvas, `#1B4D3E` deep forest green accents, responsive catalog & shopping cart grid).
- `app.js` — Vue 3 application state, computed sorters/validators, and native promise-based `fetch()` calls.

## Features Implemented
- **Lesson Catalog (`v-for`)**: Displays 10 weekly classes with subject, location, specialist teacher, price, remaining spaces, Font Awesome icon, and backend-hosted 4:3 photography (`/images/:filename`).
- **Sorting**: Sort ascending or descending by Subject, Location, Price, Spaces (Availability), or Teacher.
- **Shopping Cart & Checkout**:
  - Header Shopping Cart button enabled once at least one space is added; toggles between the Lessons Catalog page and the dedicated Shopping Cart & Checkout page.
  - Real-time space decrement/restoration when adding or removing spaces.
  - JavaScript regular expression validation for Name (`/^[A-Za-z\s]+$/`) and Phone (`/^[0-9]+$/`).
  - Submits orders via `POST /orders` and updates remaining spaces via `PUT /lessons/:id`.
- **Challenge Tasks**:
  - Multi-attribute backend search via `GET /search?q=<query>`.
  - Specialist teacher filter backed by `GET /teachers` and `GET /teachers/:id/lessons`.
  - Live purchased slot counter per lesson via `GET /enrolment/:lessonid`.

## Running Locally
Open `index.html` directly in any browser (uses the deployed Render API by default), or append `?api=http://localhost:3000` when testing against a local Express server.
