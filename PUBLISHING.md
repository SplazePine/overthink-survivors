# Publishing Overthink Survivors

The live site is the `main` branch of [SplazePine/overthink-survivors](https://github.com/SplazePine/overthink-survivors), served by GitHub Pages from the repository root.

- **Repo:** https://github.com/SplazePine/overthink-survivors
- **Play:** https://splazepine.github.io/overthink-survivors/
- **Local working copy:** `/workspace/newmann/game-studies/autistic-survivors/05-site/`

Do not edit the folders under `04-builds/`. Those are the built slices. Copy from them into this site folder, then push.

## Add a new slice

1. Create `slices/m1-slice-N/` in this folder (next number; keep the short name).
2. From the matching `04-builds/m1-slice-N-*/` folder, copy only:
   - the built `index.html`
   - `shots/`
   - `README.md`, `NUMBERS.md`, `GAPS.md`
   - `src/` if it is still small and clean (game source only)
3. Leave out zips, `run.cmd`, `tools/`, `tests/`, `results/`, `verify.sh`, and anything that is not from that slice’s game build.
4. Scan the new files for tokens, keys, credentials, local paths that contain secrets, and files from other projects. If anything like that shows up, leave it out.
5. Add a card to the landing `index.html`, **newest first**, with one line on what the slice adds and a screenshot (use `shots/turn-1280x720.png` when it exists). Link the Play button at `slices/m1-slice-N/` and the Notes button at the GitHub README for that folder.
6. Update this repo’s `README.md` with the new play link, and update the game README index at `/workspace/newmann/game-studies/autistic-survivors/README.md`.

## Push

From this folder:

```bash
git add -A
git status    # confirm no zips, no run.cmd, no secrets
git commit -m "Add slice N to the play site."
git push origin main
```

GitHub Pages rebuilds from `main` at `/`. Wait a minute, then fetch the landing page and the new slice URL and confirm they return 200 and the game page loads.

## Checks before a push

- `index.html` in each slice is the self-contained built game (it should run with no server beyond static Pages).
- No `.zip` files, no `run.cmd`.
- No tokens, API keys, private keys, or credential files.
- `04-builds/` was not modified.
