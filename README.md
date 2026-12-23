# Locke Lab

A website where anyone can create a Pokémon Nuzlocke for any game, invite their friends with a code, and track it together. Each Locke has its own builder in **Ajustes**, where you turn sections on or off, set the points, gyms, rules and roulette.

Sections you can turn on: Clasificación, Combates (draws after each gym, with a second round for 4 players), Cajas (with sprites, a graveyard and Showdown import), Intercambios, Ruleta, Normas, Historial (can't be deleted) and Tipos.

## Setting it up (once)

1. Go to the [Firebase console](https://console.firebase.google.com/) and **create a project** (Analytics isn't needed).
2. **Build → Authentication → Get started → Google → Enable**. Pick a support email and save.
3. **Authentication → Settings → Authorized domains → Add domain**: `YOUR-USERNAME.github.io`.
4. **Build → Firestore Database → Create database** (production mode, a European location).
5. **Firestore → Rules**: paste the contents of `firestore.rules` and click **Publish**.
6. **Project settings (⚙️) → Your apps → Web (</>)**: register the app and copy `apiKey`, `authDomain`, `projectId` and `appId` into `firebase-config.js`.
7. On GitHub: **Settings → Pages → Deploy from a branch → main / (root)**.

The values in `firebase-config.js` aren't secret. What protects the data is the rules: only members of a Locke can write to it, only its creator can change the settings, and nobody can edit or delete the history.

## Files

- `index.html`, `style.css`, `app.js`: the website.
- `dex.json`: the 1025 Pokémon with Spanish and English names, types and forms.
- `sprites.png`: the sprite sheet (32 columns).
- `firestore.rules`: the database security rules.

A non-profit fan project with no connection to Nintendo, Game Freak or The Pokémon Company.
