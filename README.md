# APD SWAT Training Tracker

Static web app (HTML/CSS/JS, no server) for tracking training attendance and clearances for the Full Team. Works in Safari on iPhone, installs to the Home Screen, and works offline after the first load. Data is saved on the phone.

It is a separate app from the APD SWAT Callout Tracker, with its own roster, data and Home Screen icon.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page layout |
| `roster.js` | **Default roster and training items.** |
| `app.js` | Logic: checks, history, roster editor, backup, saving |
| `style.css` | Appearance |
| `manifest.webmanifest`, `icons/` | Home Screen app name and icon |
| `sw.js` | Offline support |

## Publish on GitHub Pages

The site will be public: anyone with the URL can open it. The page has a `noindex` tag so search engines should not list it.

Use a computer. Use a **new, separate repository** (not the callout tracker's), so each app has its own address.

1. Unzip the package. Sign in at github.com. Select **+** > **New repository**. Name it (for example `training-tracker`), set it to **Public**, and select **Create repository**.
2. Select **uploading an existing file**. Open the unzipped `training-tracker` folder and drag everything inside it (all files and the `icons` folder) into the browser. `index.html` must be at the top level. Select **Commit changes**.
3. Go to **Settings** > **Pages**. Set Source to **Deploy from a branch**, branch **main**, folder **/(root)**. Select **Save**.
4. Wait 1 to 2 minutes. The URL appears at the top of the Pages screen, in the form `https://<username>.github.io/training-tracker/`.

### Updating the site later

1. Edit or re-upload the changed files on GitHub.
2. In `sw.js`, change `VERSION` (for example `"v4"` to `"v5"`), and in `app.js` change `BUILD` to match (`v5`). Do this for ANY change.
3. Commit, wait 1 to 2 minutes, then open the app on the phone while online. Check that the **Build** label next to the title shows the new number. If not, close the app fully and reopen it.

## Add to the iPhone Home Screen

1. Open the URL in **Safari**.
2. Tap **Share** > **Add to Home Screen** > **Add**. The icon is labeled "Training".
3. Open the Home Screen app once while online so it is stored for offline use.
4. **Check offline mode:** turn on Airplane Mode, close the app fully, reopen it from the Home Screen. It should load. Turn Airplane Mode off.

## If the app shows a blank or white screen

Build v12 (Callout) and v2 (Training) show a red "The app did not start" box that names the file that failed to load, instead of a blank screen.

1. On GitHub, open the repository's main page. `index.html`, `app.js`, `roster.js`, `style.css`, `sw.js`, `manifest.webmanifest` and the `icons` folder must all be listed **at the top level**, not inside a folder such as `callout-tracker/`. If they are inside a folder, move them up or upload them again from inside the unzipped folder.
2. Open the site URL in Safari (not the Home Screen icon) and check the **Build** label.
3. If the old version or a blank screen persists, tap **Clear saved copy and reload** in the red box, or in iPhone Settings > Apps > Safari > Advanced > Website Data, delete the github.io entry. Note: deleting website data also deletes saved callouts on that phone, so back up first if you can.

## How it works

Three sections: **Training**, **History** and **Roster**.

### Training

- The Full Team roster (24): Team Sergeant at the top, then Blue Team and Red Team.
- Each member has a checkbox for each item: **Present at training** and **Cleared for RBT**.
- **Search** filters by name, unit or role.
- **Share training status** sends a text listing who is checked and not checked for each item, with unit number and role. Each list puts the Team Sergeant first, then Team Leaders, then Assistant Team Leaders, then everyone else.
- **End training day** (two taps, with Undo) saves today's checks to **History**, then clears **Present at training**. **Cleared for RBT** stays until you un-check it for that person.
- If a training day was started more than 16 hours ago, a banner offers to end it and start a new one.

### History

The newest 100 saved training days. Tap one to see who was checked for each item, **Share record**, or **Delete** (two taps, with Undo).

### Roster

- **Edit** or **Add member** in the app. Changes save on this phone only and do not affect the Callout Tracker's roster.
- **Load roster from app file** switches back to `roster.js`.
- **Back up data** saves the roster, today's checks and History to a file (pick **Save to Files**). **Restore from backup** replaces all training data after a second confirming tap.

## Training items

Edit `TRAINING_ITEMS` at the bottom of `roster.js`. `daily: true` items are cleared by End training day; `daily: false` items are kept.

## Moving from the Callout Tracker

Training checks made in the Callout Tracker's old Training tab are copied over the first time this app opens, **only if** both apps run from the same GitHub account address in the same browser. A Home Screen app may keep its own separate storage, so check the counts after first opening and re-enter any missing checks.
