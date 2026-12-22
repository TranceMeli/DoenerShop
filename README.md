# DönerCrime

![Symfony](https://img.shields.io/badge/Symfony-7.4_LTS-000000?style=for-the-badge&logo=symfony&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.4+-777BB4?style=for-the-badge&logo=php&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-4FC08D?style=for-the-badge&logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Doctrine-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-axe_core-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)

A self service kiosk where guests build a doener step by step, pay and receive a pickup number. At the end every order gets a joke "DönerCrime score": the more unusual the doener, the higher the score. It is a portfolio project with a Symfony backend and a Vue 3 frontend, built for a portrait touch screen.

> Test mode only. The project never moves real money and contains neither cash register handling nor fiscalization (TSE). Card payments run against a fake gateway, and no card data ever reaches the server.

**Project status:** feature complete for the planned seven stages, a few extras are open (see [Not built yet](#not-built-yet)).

## Screenshots

| Menu | Configurator | Checkout |
| --- | --- | --- |
| ![Menu](docs/screenshots/menu.png) | ![Configurator](docs/screenshots/configurator.png) | ![Checkout](docs/screenshots/checkout.png) |

| Confirmation | Pickup display |
| --- | --- |
| ![Confirmation](docs/screenshots/confirmation.png) | ![Pickup display](docs/screenshots/display.png) |

The score card of a doener without meat, vegetables and sauce:

![Score card](docs/screenshots/score-card.png)

More screens: [kitchen board](docs/screenshots/kitchen.png) and [admin area](docs/screenshots/admin.png). All screenshots show demo data, and the food and drink pictures are generated placeholders.

## Features

* **Ordering:** a preset menu, a step by step configurator with a live price, drinks, a cart with a repeat button, and a checkout with dine in or takeaway. Prices are integer cents and are always recalculated by the server.
* **Diet and allergens:** every ingredient is marked as meat, vegetarian or vegan (one leaf or two leaves) and lists its allergens. Meat alternatives such as seitan, mushrooms, jackfruit, falafel, soy and smoked tofu are part of the demo menu.
* **DönerCrime score:** leaving out classic ingredients or adding unusual ones earns points. The score stays hidden while ordering and appears on the confirmation page as a score card, with level, stamp, a joke line and the offenses that explain every point. The server stores the offenses with the order, so later changes do not rewrite old orders.
* **Pickup numbers:** A-01 to A-999, then they start again. Numbers of open orders are skipped.
* **Order status:** the confirmation page follows the order (received, in preparation, ready) by polling the public pickup display every 5 seconds.
* **Kitchen board and pickup display:** staff move orders forward or back, also after hand out. The display at `/display` is public.
* **Admin area:** prices, availability, crime points, diet flags and allergens, creating and deleting ingredients, images (PNG, JPEG or WebP up to 1 MB) and order statistics.
* **Demo images:** the pictures of the demo doeners and drinks in `frontend/public/demo` are generated placeholder illustrations. They are not photos of real food and do not show actual portions or ingredients. The admin area can replace each of them with an own image.
* **Accessibility options:** large text, high contrast, read aloud, lower controls for wheelchair users, an idle timeout dialog, touch targets of at least 56 px. Automatic checks with axe-core find no violations on the tested pages. That is not a statement of conformity, a manual review is still needed.
* **Languages:** German, English and Turkish.

## Requirements

* PHP 8.4.1 or newer with the `pdo_sqlite` extension, and Composer
* Node.js 22 or newer
* No Docker needed. A `docker-compose.yml` exists, but it was never run.

## Installation

```bash
git clone https://github.com/TranceMeli/DoenerShop.git doener-kiosk
cd doener-kiosk

cd backend
composer install
php bin/console doctrine:migrations:migrate --no-interaction
php bin/console doctrine:fixtures:load --no-interaction
cd ..

cd frontend
npm install
cd ..
```

Then create `backend/.env.local` with a random signing secret for the login tokens. It is never committed:

```bash
JWT_SECRET=<random string of at least 32 characters>
```

A value can be generated with `php -r "echo bin2hex(random_bytes(32));"`.

## Quick start

Start the backend and the frontend in two terminals:

```bash
cd backend
php -S localhost:8100 -t public
```

```bash
cd frontend
npm run dev
```

## Usage

| Who | Address | Login |
| --- | --- | --- |
| Guest at the kiosk | http://localhost:5273 | none |
| Kitchen staff | http://localhost:5273/kitchen/login | `kitchen@example.test` |
| Admin | http://localhost:5273/kitchen/login, then "Verwaltung" | `admin@example.test` |
| Pickup display | http://localhost:5273/display | none |
| API description | http://localhost:8100/api/doc.json | none |

The two demo users are created by the fixtures for local development only. Both use the public demo password `demo-password`. Never use them outside a local database.

A first run through the kiosk: press "Bestellung starten", add a doener, open the cart (bottom right), go to the checkout, choose "Bar an der Kasse" and place the order. The confirmation page shows the pickup number and the score card. In the kitchen board the order appears in the first column.

Card payments in test mode use a token instead of card data: `tok_visa` succeeds, `tok_decline` is declined. The checkout has buttons for both.

## Configuration

| Variable | Where | Description | Default |
| --- | --- | --- | --- |
| `JWT_SECRET` | `backend/.env.local` | Signing secret for login tokens, at least 32 characters. Required for staff login. | empty, must be set |
| `APP_ENV` | environment | Symfony environment (`dev` or `test`) | `dev` |
| `DATABASE_URL` | environment | Doctrine connection | SQLite file in `backend/var/` |
| `API_TARGET` | environment of Vite | Backend address the frontend proxies `/api` and `/uploads` to | `http://localhost:8100` |

Secrets belong only in `.env.local`. The committed `.env` holds empty placeholders.

## Tests and checks

Backend, in `backend/`:

```bash
composer cs
composer stan
composer test
```

Frontend, in `frontend/`:

```bash
npm run lint
npm run format:check
npm test
npm run build
```

End to end tests with Playwright and axe-core start their own backend on port 8101 (test environment, own database) and their own Vite server on port 5274, so development data stays untouched. Install the browser once, then run:

```bash
npx playwright install chromium
npm run test:e2e
```

The screenshots in this README are created from demo data with `SCREENSHOTS=1 npm run test:e2e -- screenshots`.

### Test dashboard

```bash
cd frontend
npm run test:report
```

This runs the backend, frontend and browser tests and writes four pages and a short Markdown version, `test-dashboard.md`, to `test-report/` (git ignored). Open `test-report/index.html` in a browser.

* **Dashboard:** release status, key figures, failures, testing pyramid, duration, trend, slowest tests, coverage and dependency audits
* **Tests:** all tests with search and filters
* **Coverage:** frontend unit test coverage per file
* **Runs:** history of the runs on this machine

`npm run test:dashboard` rebuilds the pages from the last results. The backend reports no coverage because that needs Xdebug or PCOV.

![Test dashboard](docs/screenshots/test-dashboard.png)

The browser tests run in Chromium at the kiosk size and at a phone size. In CI they also run in Firefox and WebKit. To include those two locally, install them with `npx playwright install firefox webkit` in `frontend` and set the environment variable `CI` to `true`.

A failed browser test is tried once more. If it passes then, it counts as flaky: it is listed separately and the release status turns yellow. Screenshots and traces of failed tests are in `playwright-report/index.html`.

### Pipeline

The GitHub Actions workflow runs on every push and pull request. Three jobs run in parallel and a fourth one builds the dashboard from their results, also when a test failed.

| Job | Does |
| --- | --- |
| backend | code style, static analysis, PHPUnit |
| frontend | lint, format check, Vitest with coverage, build |
| e2e | Playwright and axe-core in Chromium, Firefox, WebKit and a phone size |
| report | builds the dashboard, shows the Markdown version on the summary page of the run and uploads everything as the artifact `test-dashboard` |
| publish | puts the dashboard of `main` on GitHub Pages |

Every push to `main` publishes the dashboard at https://trancemeli.github.io/DoenerShop/. The page is public and contains test names, durations, coverage and failure messages. It needs the source under **Settings, Pages** set to GitHub Actions. For other runs, the summary page of the run shows the short version. The artifact `playwright-report` has the screenshots and traces of failed browser tests.

### What the tests cover

| Layer | Where | Focus |
| --- | --- | --- |
| Unit, backend | `backend/tests/Unit` | Price, crime score, pickup numbers, order status machine |
| Integration, backend | `backend/tests/Functional` | API endpoints with a real test database, validation errors, 401 and 403 for every protected route, forged, expired and tampered tokens, login rate limit, no internal details in error answers |
| Unit, frontend | `frontend/tests/unit` | Stores, API client error handling, router guard, polling, components, contrast of the color tokens |
| End to end | `frontend/tests/e2e` | Ordering flows, kitchen board, admin area, access rules in the browser, failures such as a lost connection, keyboard use, axe-core checks on the main screens |

Not covered yet: real phones and Safari itself, load and performance tests, and a manual accessibility review with assistive technology. Passing axe-core checks do not prove accessibility conformity. Run `composer audit` and `npm audit` from time to time to check the dependencies.

## Project structure

```text
backend/     Symfony API: controllers with DTOs, services, Doctrine entities, fixtures, tests
frontend/    Vue 3 app: kiosk, kitchen board, pickup display and admin area, tests
docs/        Architecture notes, mockups and screenshots
```

* `docs/architecture.md` explains the structure, the price rules, the score and the decisions for the ordering flow.
* The design tokens (the only place with colour values) are in `frontend/src/styles/tokens.css`. The palette is Glutrot, Grillbraun, Fladenbrot, Salatgrün and Kohle on Joghurtweiß, and the contrast pairs are checked in `frontend/tests/unit/contrast.spec.ts`.
* `docs/mockups/score-card.html` holds the mockups of the score card.

## Packages

Backend: Symfony 7.4 LTS (framework, security, rate limiter), Doctrine ORM and migrations with SQLite, `firebase/php-jwt` for login tokens, `nelmio/api-doc-bundle` for the OpenAPI description. `firebase/php-jwt` replaces the usual Lexik bundle, which needs the `sodium` extension. Development tools are PHPUnit, PHPStan and PHP CS Fixer.

Frontend: Vue 3, Pinia, Vue Router, vue-i18n, Tailwind CSS 4, Lucide icons (`lucide-vue-next`, ISC license, decorative and always next to a text label), and the fonts Inter and Space Grotesk, bundled locally. Development tools are Vite, TypeScript, Vitest, Playwright with axe-core, ESLint and Prettier.

## Not built yet

* Mercure live updates. Kitchen board, display and order status poll every 5 seconds instead.
* A Stripe test mode adapter. The `PaymentGateway` interface is ready, the fake gateway is used.
* Creating and deleting drinks and doeners, and editing the allergens of drinks in the admin area.
* Real product photos. Doeners and drinks show generated placeholders, single ingredients have no pictures.
* Docker Compose is written but was never run. The GitHub Actions workflow runs the checks and tests on every push.
* Allergen, diet and price data in the demo menu is a placeholder and must be checked by the operator.

## Help and support

Questions and bug reports go to the [issue tracker](https://github.com/TranceMeli/DoenerShop/issues).

## Contributing

There is no separate `CONTRIBUTING.md` yet. Run the checks from [Tests and checks](#tests-and-checks) before every change and keep commits small, with a short English message.

## License

Released under the [MIT License](LICENSE). Third party packages, icons and fonts keep their own licenses.
