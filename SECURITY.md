# Security policy

## Reporting a vulnerability

Please report security problems privately, using **"Report a vulnerability"** on this
repository's **Security** tab (GitHub private vulnerability reporting). Don't open a public issue
or pull request for them.

Include what you found, how to reproduce it, and what an attacker could do with it. Reports are
handled privately until a fix is out, and you'll be credited unless you'd rather stay anonymous.

## What's in scope

The site has no server-side code: it is static files, and every tool runs in the visitor's
browser. The issues we care most about are anything that could:

- send a visitor's files, text or other data off their device (a gap in the Content Security
  Policy, the build scan or the end-to-end network guard counts);
- run attacker-controlled script in the site's origin (for example through a crafted input file);
- make a tool claim something it didn't do (such as reporting metadata as removed when it wasn't);
- weaken the supply chain (dependencies, CI workflows).

Only the latest version of the site and the `main` branch are supported.
