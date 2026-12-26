# Little Royale

The boutique lives at / and the owner panel at /admin. The storefront uses responsive HTML, CSS, JavaScript, a Three.js gift and confetti scene, and local font files. The application runs as a Cloudflare Worker behind Sites sign-in. D1 stores content, orders and subscribers. R2 stores uploaded images. The server authenticates all admin endpoints against the ADMIN_EMAIL secret and the verified identity supplied by Sites. Keep this Worker behind that trusted gateway.

## Using the boutique

1. Open the admin panel with the site owner account. Enter the shop contact email and confirm delivery fees, size guidance and return terms in Shop settings.
2. In Products, set the names, images, PKR prices, sizes, stock availability and collections. Open a product and use Move to first to feature it before the other pieces. Tag occasion names exactly as they appear in Occasions. Enter the product codes on the relevant style inspiration cards.
3. Replace sample reviews with permitted customer feedback. Clear the sample flag only for authentic reviews. Use Save changes to apply edits across tabs.
4. Manage cash-on-delivery orders in Orders. Customers track their order with the order number and checkout email. Subscribers collects signups without sending campaigns. There is no card gateway, courier integration or automatic email delivery.
5. Prices settle in PKR. USD and AED estimates use fixed rates in public/store.js.

## Local development

Use Node.js 24 or newer. Install with npm ci. Run npm run dev and visit http://127.0.0.1:5173. The development server simulates an authenticated owner on loopback. Set LOCAL_ADMIN_PASSWORD to enable HTTP basic authentication with the username admin. Keep development local. The local database and uploads stay in .local.

## Build and verify

Run npm run build followed by npm test. The build bundles static assets and the Worker into dist/server/index.js. Deploy this entrypoint with .openai/hosting.json and drizzle/0000_shop.sql. Tests use the packaged Worker, a disposable in-memory database, and simulated DOM events. Hosted database and object storage bindings are DB and BUCKET.
