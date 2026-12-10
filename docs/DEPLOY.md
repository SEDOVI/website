# Deploy

What reaches users, how, and who starts it. Two things ship separately: the website
sedovi.nl and the contact form server on sedovi.net. The contact form server does not
ship because a PR merged. The website does: GitHub Pages publishes `main`, so merging a
PR to `main` puts it live on sedovi.nl. When the owner asks for a change to the website,
publishing is part of the job, so the chat that does the work merges it. The contact
form server ships only when the owner starts it, or any Claude chat on the owner's word.

"On the owner's word" means the owner said so, in this chat or passed on by another chat
in the owner's own words. "Go" in reply to a question counts. If the chat sees a real
risk, it says so in one sentence and goes ahead without waiting.

| What | How it goes live |
|---|---|
| Website sedovi.nl (the HTML pages, `assets/`, `en/`, `CNAME`) | GitHub Pages builds `main` on every push, see [Website](#website) |
| Contact form server (`_server/`, served as sedovi.net on Strato) | Not recorded in the repo, see [Contact form server](#contact-form-server) |

## Before anything ships: CI

The repo has no CI workflows and no required checks. `main` has no branch protection.

## Website

GitHub Pages serves sedovi.nl from the root of `main` with its own Jekyll build. The
`CNAME` file holds the domain. There is no build step in the repo. Jekyll skips
`_server/`, so the contact form code is not published on sedovi.nl. `_config.yml` keeps
`docs/` off the site in the same way. Pages serves the
legal pages without `.html`.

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

### Secrets and settings

- **No secret value ever goes in the repo, a PR or a chat.**
- **Secrets:** `config.php` holds the mailbox password and exists only on the server.
  Create it there from `_server/private/config.example.php`. Git ignores
  `_server/private/config.php`.

## Rules for agents

- Never ship on your own initiative. After a merge the work waits until the owner says
  to ship. You may say that something is ready and ask. On this repo the merge itself
  publishes the website. Website work the owner asked for is merged by the chat that
  does the work; a website change the owner did not ask for is not merged until the
  owner says so.
- On the owner's word, any chat ships what the owner named, at once. No repo rule, open
  card, card condition or audit suggestion holds it back. A real risk gets one sentence,
  and the work goes ahead. A worker (a subagent) never ships; the chat that has the
  owner's word does.
- Nothing ships unattended: no scheduled task or background run deploys, uploads or
  submits anything.
- Guard hooks stay as they are. When one blocks a step, give the owner the one command
  to run.
- Never use production data for testing. Test the contact form locally with `php -S` on
  `_server/public/` and Mailpit on port 1025, as `_server/README.md` describes.
- Changes to the contract between the website and the contact form (the fields
  `contact.php` reads) are backward-compatible by default: the page in a visitor's
  browser and the new script must work together.
