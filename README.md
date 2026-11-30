# ClickBank Energy Mint

An interactive kinetic tapper web app built with React, Vite, Tailwind CSS, TypeScript, and Firebase. Tap or click to generate ClickBank Energy, build combos, run background auto-tap nodes, unlock permanent achievement multipliers, forge 1-of-1 Genesis Coins, and export a 1-supply Solidity ERC-20 deployment kit.

Licensed under the [MIT License](./LICENSE).

## Run Locally or in GitHub Codespaces

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

## Deploy & Run on GitHub Pages

This repository includes `.github/workflows/deploy.yml` for zero-config hosting on GitHub Pages:

1. Push this project to a GitHub repository on the `main` branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Wait for the **Deploy to GitHub Pages** workflow to complete and open your live `https://<username>.github.io/<repo-name>/` URL.
5. *(Optional for Google Sign-In)* In **Firebase Console → Authentication → Settings → Authorized domains**, add `<username>.github.io` so the Global Leaderboard sign-in works on your GitHub Pages domain.
