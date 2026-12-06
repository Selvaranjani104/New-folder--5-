# SKY TAXI

SKY TAXI is a static HTML, CSS, and JavaScript game. It has no build step, package installation, or server-side runtime.

## Deploy to Vercel

1. Import the Git repository into Vercel.
2. Set **Root Directory** to `SKI TAXI`.
3. Use the **Other** framework preset. Leave the install and build commands empty; use `.` as the output directory if Vercel requests one.
4. Deploy. The site opens at `index.html`; level pages and their relative CSS/JavaScript paths are served from the same project root.

The included `vercel.json` opts out of framework auto-detection so Vercel serves the project as a static site. No environment variables are required.

For a local Vercel CLI deployment, run `vercel --cwd "SKI TAXI"` from the repository root. Link the project when prompted, then use `vercel --prod --cwd "SKI TAXI"` to publish the production deployment.

## Local preview

From the repository root, serve the game folder with any static HTTP server. For example, with Python installed:

```powershell
python -m http.server 8000 --directory "SKI TAXI"
```

Then open `http://localhost:8000/`. There is no build or install step.

## Notes

- Player progress and settings are saved in the visitor's browser with `localStorage`; they are not shared across browsers or devices.
- Levels unlock in order after the previous level is completed; already-completed flights remain replayable. Clearing all five levels reveals the final victory screen and a Play Again option.
- Fonts load from Google Fonts when available and fall back to local system fonts if the request is unavailable.
- Serve the files over HTTP during local testing so browser storage and module loading match the deployed site.
