# Google Sheet for pass/fail checks

The app sends each check to `submit-check`, which passes it to a small script inside the Sheet. The script adds one row to the **Checks** tab.

## Setup, once

1. Open the Sheet. Choose **Extensions > Apps Script**.
2. Delete what is there, paste in all of `checks.gs`, and save.
3. Pick **setup** in the function menu and click **Run**. Approve the permission request. Copy the passcode from the log.
4. Choose **Deploy > New deployment > Web app**. Set **Execute as** to *Me* and **Who has access** to *Anyone*. Deploy, then copy the web app URL.
5. In Netlify, add two environment variables for functions, for production and deploy previews, and mark the passcode as secret:
   - `CHECKS_SHEET_URL`: the web app URL, ending in `/exec`
   - `CHECKS_SHEET_PASSCODE`: the passcode
6. Redeploy the site. The app starts asking the question once both variables are set.

"Anyone" lets the app reach the script. It does not share the Sheet. Without the passcode, the script adds nothing and returns nothing.

## Keeping it working

- Columns can be moved or added, but don't rename the **Checks** tab or its headers. If one is missing, the app tells the clinician the check was not saved.
- After changing the script, use **Deploy > Manage deployments > Edit > New version**, which keeps the same URL.
- The Summary tab matches the wording in `src/lib/checks.js`. Change both together.
