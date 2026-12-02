DEPLOYMENT
Prepare the project for deployment from GitHub to Vercel.
- The repository must be safe to push directly to GitHub.
- Add an appropriate .gitignore.
- Never commit secrets or the real AMAP_API_KEY.
- Keep AMAP_API_KEY server-side only.
- Provide .env.example with an empty AMAP_API_KEY value.
- Ensure the production build works on Vercel without special local dependencies.
- Mock mode must still work when AMAP_API_KEY is not configured.
- After implementation, run a production build and fix all deployment-blocking errors.
- Add a short README section covering:
  1. push to GitHub
  2. import repository into Vercel
  3. add AMAP_API_KEY in Vercel Environment Variables
  4. redeploy
Do not add Docker, CI/CD pipelines, or unnecessary deployment infrastructure.