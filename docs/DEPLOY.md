# Deploy

Shipping follows the global `## Shipping` rule in `~/.claude/CLAUDE.md` and
`~/.gemini/GEMINI.md`. This file holds
only how this repo ships.

Two parts ship separately: the website sedovi.nl and the contact form server on
sedovi.net. GitHub Pages publishes `main`, so merging a PR to `main` puts the website
live: a merge here is a ship.

| What | How it goes live |
|---|---|
| Website sedovi.nl (the HTML pages, `assets/`, `en/`, `CNAME`) | GitHub Pages builds `main` on every push, see [Website](#website) |
| Contact form server (`_server/`, served as sedovi.net on Strato) | Not recorded in the repo, see [Contact form server](#contact-form-server) |

## Before anything ships: CI

The repo has no CI workflows and no required checks. The `protect-main` ruleset makes
`main` PR-only with squash merges.

## Website

GitHub Pages serves sedovi.nl from the root of `main` with its own Jekyll build. The
`CNAME` file holds the domain. There is no build step in the repo. Jekyll skips
`_server/`, so the contact form code is not published on sedovi.nl. `_config.yml` keeps
`docs/` off the site in the same way. Pages serves the legal pages without `.html`.

Checks after a merge: not recorded in the repo.

Rollback: revert the commit on `main` with a PR. Pages publishes the revert when it
merges.

## Contact form server

The form on sedovi.nl posts to `https://sedovi.net/contact.php` on Strato webhosting.
`_server/public/` is the web root of sedovi.net (webspace folder `/form/public`).
`_server/private/` sits next to it, outside the web root, with PHPMailer, `config.php`
and the `ratelimit/` folder. Details are in [`_server/README.md`](../_server/README.md).

How the files reach Strato, the checks after an upload and the rollback: not recorded
in the repo.

### Secrets

`config.php` holds the mailbox password and exists only on the server. Create it there
from `_server/private/config.example.php`. Git ignores `_server/private/config.php`.

## Project rules

- Test the contact form locally, never against production: `php -S` on `_server/public/`
  with Mailpit on port 1025, as `_server/README.md` describes.
- Keep changes to the fields `contact.php` reads backward-compatible: a page already
  open in a visitor's browser must still work with the new script.
