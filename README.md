# Cotton Bazar Nepal • store preview

Use Node 24. Run node test.mjs for isolated checks. Run node server.mjs and visit http://127.0.0.1:3030/#sizes for the catalogue. Opening index.html directly also shows all size choices and WhatsApp links.

GitHub Pages serves index.html in catalogue mode with WhatsApp enquiries. The Node server serves storefront.html at / with accounts and inventory. Keep private data and activation files off GitHub. Run the server from a private working directory outside the checkout. Update the server asset list when adding new local files.

## Catalogue

Keep products.json as an array. Give each design, fabric and size combination its own permanent SKU. Example only, with no confirmed inventory

    [{"sku":"example-01","name":"Example print","size":"Queen","dimensions":"enter dimensions with units","cotton":"enter fabric","price":100,"stock":0,"photo":"example.jpg"}]

Use Single, Double, Queen, King or Super King. Prices are whole NPR. Copy actual JPG or PNG images to public. The JSON file seeds new SKUs when the server starts. Existing products are managed in the admin dashboard. Stock is the opening quantity only. Each item has one shared inventory across all three pickup stores.

## Order operations

Use a private terminal on the server. Run node manage.mjs list to see pending customer details, node manage.mjs stock for quantities, node manage.mjs restock SKU QTY for additions, node manage.mjs complete ID after collection or node manage.mjs cancel ID to release stock. Confirm pickup manually. There are no automatic messages or payments.

## Deployment

This is a local prototype with checkout disabled. For testing on localhost in PowerShell set $env:PICKUP='yes' before starting the server. Use fictional customer data only during tests. Before public launch confirm prices and pickup policy, configure HTTPS, anti-spam limits, order review and cancellation procedures, privacy and retention, and private backups. Use one Node process with a persistent SQLite volume outside public. Set DB_PATH to its absolute database path, HOST to the host binding and ORIGIN to the exact HTTPS storefront origin without a trailing slash. Never expose the project root or commit a customer database. Do not deploy the store on GitHub Pages.

## Accounts
Run node activate.mjs in the same private directory as node server.mjs, with the same DB_PATH and ORIGIN. Open Admin-setup.html privately within 24 hours and choose a password for admin. Running activation again replaces an unused link. After activation it cannot reset an account. Never share the setup file. For a different server create a fresh setup link there.
Customers create a username and password using Log in. Login is required for checkout. Orders created before accounts are visible only to the admin. The dashboard includes pickup details and customer contact information. Use Refresh to check for new orders. Sign out on shared devices. No automated password recovery, MFA or email verification is configured. Use HTTPS and configure trusted client identification and rate limiting before public deployment.


## Store manager
Open /preview.html for sample data. The preview uses temporary browser memory only, with no admin login. Reload to reset it. You can also open public/preview.html directly on your laptop.

Sign in at / as admin to open /admin. Only the admin can retrieve all orders, change pending orders or save products. Use Products to add a unique SKU, image, fabric, size, dimensions, price and quantity. The store reads the latest products on reload. Images and changes stay in SQLite. Set zero stock to show Sold out. Back up the database separately and privately.

Inventory highlights quantities of three or fewer. Orders can be marked complete after pickup or cancelled to restore the units. Overview includes completed sales by original order date in Nepal time. Pending pickup and low stock are current totals across all dates. WhatsApp messages are outside the order database.

## Cotton Bazar collections
The folders supplied in December produced 106 images. There are 7 shared Anokhi designs with King and Queen variants, 15 Velvet designs in Queen and King, 46 Double listings and 19 Kids listings. Names are descriptive. Prices use Nepalese rupees. New entries are flagged pending until the store confirms inventory. Edit each product in Admin and set available units, fabric, price and dimensions. Use the dashboard instead of the command-line restock operation for initial confirmation. The browser catalogue fallback is a static snapshot for file previews. Always run the server for current data and admin access. Product enquiries go to WhatsApp and are separate from checkout.
