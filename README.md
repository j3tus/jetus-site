# jetus.org

Personal website/portfolio, served at jetus.org via GitHub Pages (custom domain via `CNAME`).

Static site, no build step: `index.html`, `css/`, `js/` and `assets/` (launch videos for each project, 1080p with 720p versions for small screens).
A meta Content-Security-Policy in `index.html` replaces the security headers GitHub Pages cannot send.

## Rollback

The previous version of this site (single landing page) is saved as tag `backup-pre-cream-20261115` and branch `backup/pre-cream-20261115`.
To go back: `git revert` the redesign commit on `main`, or reset `main` to that tag.
