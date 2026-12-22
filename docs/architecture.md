# Architecture

Two separate projects in one repository.

- `backend/`: Symfony JSON API, Doctrine ORM, JWT security, Mercure publishing.
- `frontend/`: Vue 3 single page app with Pinia, Vue Router, vue-i18n and Tailwind CSS.

Money is stored as integer cents. The server calculates every price.
Design colors live only in `frontend/src/styles/tokens.css`.

## DönerCrime score and diet

- Every ingredient has a `diet` (MEAT, VEGETARIAN, VEGAN), a `classic` flag and `crimePoints`.
- Leaving out a classic ingredient or adding a non-classic one adds its crime points. Leaving a whole category empty adds the category's `emptyCrimePoints`.
- Meat alternatives such as soy meat, jackfruit, smoked tofu and falafel cost no crime points.
- `CrimeScoreCalculator` is a pure service. The server calculates the score and never trusts the client. The score is stored as a snapshot on each order item.
- The diet of a product is the least vegan class of its ingredients.

## Catalog changes and images

* New ingredients are appended to a category. The code is generated from the name and stays unique. The diet is never preselected and must be chosen.
* Deleting is refused with HTTP 409 while a doener uses the ingredient and for the last ingredient of a required category. Orders store a snapshot of their ingredients, so history is not affected.
* Images are stored in `backend/public/uploads` under a random name. The type is read from the file content, only PNG, JPEG and WebP up to 1 MB are accepted, SVG is not. The folder content is not committed.

## Security

* Login at `POST /api/auth/login` returns an HS256 signed token. The secret comes from `JWT_SECRET` in `.env.local`.
* The `api` firewall is stateless. `/api/kitchen` needs `ROLE_KITCHEN`, `/api/admin` needs `ROLE_ADMIN`, which includes the kitchen role. Menu, health, placing an order, login and the pickup display are public.
* Login attempts are limited to 5 per minute and client address.
* Prices, crime scores and pickup numbers are always calculated on the server.

## Live updates

The kitchen board and the pickup display poll every 5 seconds. Mercure is planned as a faster channel and the polling stays as the fallback.

## Ordering flow decisions

The kiosk flow was compared with published case studies and analyses of the Burger King ordering apps and kiosks. What was taken over and what was not:

* Few options on the start screen: one button.
* Costs early: the footer shows item count and total on every kiosk page, the checkout lists the items next to the total.
* Status stays visible: the confirmation page follows the order through the kitchen. It reads the public pickup display, which lists new orders and orders in work together, so the page shows "in preparation" for both.
* Adding several items takes long: every cart line has a repeat button.
* Large images instead of long texts: ingredients, doeners and drinks can have an image. The demo menu has none.
* Few pop-ups: only the idle timeout dialog.
* Not taken over: reordering a previous order. The kiosk is shared and anonymous, so it keeps no order history. Delivery does not exist here, so there are no delivery costs.
