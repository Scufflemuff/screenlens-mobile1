# ScreenLens Mobile

Installable Safari web app for camera-based visual reading. The iPhone captures selected still frames while this page is open; a Vercel serverless function forwards each frame to the OpenAI Responses API. The OpenAI API key stays server-side.

## Requirements
- iPhone 12–14 with iOS 16+ recommended, Safari, internet access.
- OpenAI API key with API billing enabled.
- Vercel and GitHub accounts for the easiest deployment path.

## Limits and privacy
- Camera access requires HTTPS (localhost is an exception).
- Keep Safari/the installed web app foregrounded and the iPhone awake. iOS may suspend camera access in the background or when locked.
- This is change-detected snapshots, not continuous video upload. It sends a JPEG only when the image changes enough and at least four seconds have elapsed since the prior request.
- The app does not intentionally persist captured images. Frames are sent to your Vercel function and OpenAI for processing. Avoid sensitive content.
- `APP_ACCESS_CODE` is a basic shared gate, not full authentication. Keep the URL and code private.

## Deploy from an iPhone
1. Download and extract the ZIP in the Files app.
2. In Safari, create a **private** GitHub repository named `screenlens-mobile`.
3. Upload these files preserving paths: `index.html`, `api/analyze.js`, `package.json`, `vercel.json`, `manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `.gitignore`. If mobile upload cannot create folders, create `api` and `icons` folders in GitHub and add each file using its full path in the web editor.
4. Sign in at https://vercel.com using GitHub. Choose Add New → Project and import the private repository.
5. Use Framework Preset **Other**. No build command or output directory is needed. Deploy.
6. In Vercel Project → Settings → Environment Variables, add:
   - `OPENAI_API_KEY` = your secret OpenAI API key
   - `APP_ACCESS_CODE` = a long private code you create
   - `OPENAI_MODEL` = `gpt-4.1-mini`
7. Save, then redeploy the latest deployment so the variables take effect.
8. Open the Vercel HTTPS URL in Safari. Tap Share → Add to Home Screen → Add.
9. Open ScreenLens from the Home Screen, enter the `APP_ACCESS_CODE` under Monitoring Settings, tap Start camera and allow camera access. Keep it open and the phone awake.

Never put the OpenAI key in the browser, GitHub, or a URL.

## Use
- Start camera requests rear-camera access.
- Stop ends the camera stream.
- Check interval is 2–10 seconds. AI requests have a four-second minimum gap.
- Sensitivity controls how much the image must change before sending a frame.
- Recent activity shows up to eight results in the current page session.

## API
`POST /api/analyze` with header `x-screenlens-code: <APP_ACCESS_CODE>` and JSON body `{"image":"data:image/jpeg;base64,..."}`. The function calls `https://api.openai.com/v1/responses` and returns `{detected, question, answer, explanation}`.

## Troubleshooting
- Camera not available: use Safari at the HTTPS Vercel URL, not an embedded browser; check website camera permissions in iPhone Settings.
- 401: check `APP_ACCESS_CODE`; redeploy after changing environment variables.
- Missing key: verify `OPENAI_API_KEY` in Vercel Production and redeploy.
- API error: check API billing, key validity and model access.
- Too many requests: raise the interval or lower sensitivity.
- Monitoring stops after switching apps: expected iOS foreground-camera limitation; reopen and restart.
