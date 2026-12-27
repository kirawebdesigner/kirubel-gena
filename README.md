# Gena by Candlelight

A private, bilingual Christmas guestbook built from the supplied Lalibela island, Three.js scene and Web Audio score. The public page is a welcome screen. Only a valid family invitation can load the personal letter and leave a gift. Anyone holding the family link can pass it on. The owner code is separate and should never be sent to guests.

## Open and share

The owner can open the information icon, select **Owner access**, enter the original owner code and choose **Copy family invitation**. The guest link keeps its key in a URL fragment. The site removes that fragment after opening and retains access in the current browser tab. Copy the invitation from the owner dialog instead of copying the address bar after opening a link. Use **Leave this celebration** in the information menu to remove access from the tab.

The server stops accepting gifts at midnight on January 7, 2027 in Addis Ababa. At that point, reopen **Owner access** to read the notes. Guests never receive note text or names. Guests see up to 16 wrapped gifts on the island and a total count. Virtual gifts are free. There is no payment or tipping system.

## Change the icon

Replace `web/mark.svg` to change both the browser tab icon and the mark next to Gena. To use separate icons, change the corresponding paths in `web/index.html` and add any new file to the copy list in `build.mjs`. Files under `public/` are generated on each build.

The visual scene is in `web/scene/`, the music in `web/audio/` and the site layout in `web/style.css`. The English and Amharic sample letter is in `lib/letter.js`. The deployed family letter comes from server configuration.

## Build and test

Use Node.js 24 and npm. Run these commands in the extracted folder.

```sh
npm ci
npm test
npm run build
npm run demo
```

For the local demo, open the family URL printed by the server. The demo uses temporary data and a disposable owner code, with no live credentials or account access. Stop it with Ctrl+C. The demo randomly generates its credentials on every start. To test the owner side after the unlock date locally, run the demo with the --open flag.

```sh
npm run demo -- --open
```

The test suite uses an in-memory store. It covers invitation and owner authorization, duplicate gift submissions, legacy gifts, empty and oversized inputs and the exact Addis Ababa unlock boundary.

## Hosting

Vercel builds the frontend under public and serves the function at /api/gena. The production deployment uses a private Vercel Blob store. The app stores each new note in a separate authenticated, encrypted file. The file path includes an encoded wrapping choice and a unique request ID. The guard in lib/celebration.js controls the opening date and restricts access. This is a server-enforced time lock. A hosting administrator with access to server secrets could access the underlying data.

Keep the existing production secrets in Vercel. No secrets, family links or guest records are included in this archive. Avoid overwriting project settings on redeploy.

| Setting | Purpose |
| --- | --- |
| BLOB_READ_WRITE_TOKEN | Platform-managed access to the private store |
| GENA_FAMILY | Random 32-character base64url invitation key. Rotating it invalidates family links after redeployment. |
| GENA_OWNER_DIGEST | SHA-256 digest in hex of the existing high-entropy owner code |
| GENA_SEAL_KEY | Random 32-byte key in hex for new gift files. Losing or changing it without migrating records makes notes unreadable. |
| GENA_LETTER | Optional server-only JSON object. Each of the en and am keys holds an array of paragraphs. If unset, the demo letter is used. |
| GENA_ARCHIVE | Private JSON array containing legacy gift records copied at migration time. This is a one-time snapshot. |

The earlier private site has its own database. Use only the new Vercel invitation when collecting gifts. Future additions on the old host do not sync automatically.

Source art and music come from the supplied Gena experience. The build includes the Three.js and font license files. The interface uses Cormorant Garamond, DM Sans and Noto Sans Ethiopic.
