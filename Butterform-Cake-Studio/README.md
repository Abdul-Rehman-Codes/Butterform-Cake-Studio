# Butterform Cake Studio

Design a custom cake in 3D, reserve a pickup window and follow the order from the baker’s desk. Sargodha, the menu and PKR prices are sample bakery details for this Web Technologies project.

## Open it

**Quick preview.** Double-click `Cake-Studio-Preview.html` to try the complete designer offline. It includes the collection, live model, lettering and price calculation.

**Full website.** Install Node.js 24. Extract the ZIP and double-click `Start-Windows.bat` inside the project folder. Keep the terminal open. It displays your private baker password and the website address, `http://localhost:3000`. On macOS or Linux, open a terminal in the extracted folder and run `npm start`. For the included tests run `npm test`.

No npm packages are needed. The first local order creates a SQLite database in `.data/`. It stays on disk after you close the server. The local baker password and session secret are generated on the first launch.

## Five-minute classroom demo

1. Open **Cherry Ribbon** and select **Customize**. Change the shape and weight. The price changes immediately.
2. Change the sponge and filling to open the layer view. Switch the buttercream and topping in **Finish**. Choose **Lettering** and type “Happy Birthday, Azka!” to write directly on the top of the cake.
3. Drag to rotate or use the arrow keys while the cake has focus. **Studio view**, **From above** and **See layers** move the camera. People who prefer reduced motion get a still cake.
4. Click **Choose pickup**, use a future date and free window, then reserve the cake. Copy the tracking code. Payment is due at pickup.
5. Open **Baker desk** in the footer, sign in with the password from the terminal, open the order and mark it **Baking**. Enter the code in **Track order** to see the updated status. The next steps are **Ready for pickup** and **Collected**.

## How to explain the project

| Part | Files | Responsibility |
| --- | --- | --- |
| Frontend | `public/index.html`, `public/style.css`, `public/js/app.js`, `orders.js` | Shows the bakery, changes the design, sends pickup requests and displays tracking. |
| 3D model | `public/js/cake.js` | Builds the sponge, buttercream, piping, cherries, daisies and candles from geometry. WebGL draws the model with depth. A Canvas renderer handles browsers without WebGL. |
| Shared menu | `public/js/catalog.js` | Lists valid cake choices and calculates the same prices on the client and server. |
| Backend | `server/api.cjs`, `api/studio.js` | Validates orders, recalculates the price and controls access to the baker desk. |
| Database | `server/store.cjs`, `database/supabase.sql` | Saves each design and pickup. A unique constraint on date and window prevents double booking. |
| Local server | `server/local.cjs` | Serves the frontend and API on one address and creates local settings. |

An order stores its code, chosen design, price, pickup details, contact information and status. Public tracking only returns the design, price, pickup, status and code. Contact details are available in the baker desk. Each date has three pickup windows, with one cake per window. A unique request ID protects against repeat clicks and retries.

## Upload to GitHub

Create an empty repository called `butterform-cake-studio`. Open a terminal in the folder containing `package.json`. Substitute your GitHub username below.

```sh
git init -b main
git add .
git commit -m "Build cake designer, pickup API and order database"
git remote add origin https://github.com/YOUR-USERNAME/butterform-cake-studio.git
git push -u origin main
```

The included `.gitignore` excludes the local database, secrets and any real customer orders.

## Deploy on Vercel

1. Create a Supabase project. In its SQL Editor run `database/supabase.sql`. Enable the Data API for the public schema if your project has it disabled.
2. Copy the project URL and a backend secret key from its settings. On Vercel import your GitHub repository. Use **Other** for the framework, the folder containing `package.json` as the project root, and Node.js **24.x**. The supplied `vercel.json` uses `public` for static files. Vercel runs the function under `api/`.
3. In the Vercel environment settings enter the four values below. The browser only talks to your own API. Keep the database key and baker password in server settings.
4. Deploy, then place one sample order, use its tracking code and mark it ready from the baker desk. Redeploy after changing the environment variables. Use the deployment link for the course submission.

| Environment variable | Value |
| --- | --- |
| `SUPABASE_URL` | HTTPS URL of the Supabase project |
| `SUPABASE_SECRET_KEY` | Server-only secret key, or the legacy service-role key |
| `BAKER_PASSWORD` | A private password with at least 12 characters |
| `SESSION_SECRET` | At least 32 random characters |

Generate a session secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

[GitHub guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) · [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js) · [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
