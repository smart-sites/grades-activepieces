# Grades.com for Activepieces

Grades.com reviews in [Activepieces](https://www.activepieces.com): start a flow when a business gets a new Google or other review, reply to reviews, draft replies with Grades.com AI and send review requests. Built on the [Grades.com Reviews API](https://app.grades.com/openapi.json).

## Install

In Activepieces, go to **Settings > My Pieces > Install Piece** and enter the npm package name:

```
@gradescom/piece-grades
```

## Connect

Sign in at [my.grades.com](https://my.grades.com), open **Reviews MCP > API keys** (or [my.grades.com/connect](https://my.grades.com/connect)) and create a secret key with the scopes `reviews:read`, `reviews:write` and `companies:read`. Paste the key (it starts with `gk_live_`) into the Grades.com connection.

## Trigger

- **New Review:** starts the flow when Grades.com finds a new review of the chosen business. Turning the flow on registers a signed Grades.com webhook; every delivery's `X-Grades-Signature` is checked, and turning the flow off removes the webhook.

## Actions

- **Find Reviews:** search reviews by text, rating, site, publish date or whether they still need a reply
- **Get Review:** one review with its rating, text and reply
- **Reply to Review:** post a public reply as the business (Google replies go live on Google; other sites get a saved reply and a link to paste it)
- **Draft Reply with AI:** a suggested reply in the business's voice from Grades.com AI; nothing is posted or saved
- **Send Review Request:** email (or text, with the customer's recorded consent) one real customer asking for a review. Ask every customer the same way: no filtering for happy customers, no incentives.
- **List Businesses:** the businesses and locations the key can reach
- **Custom API Call:** any other Grades.com Reviews API endpoint

Outputs are flat records, ready for tables and spreadsheets.

## Build

The piece is built the way Activepieces builds its own pieces: inside an Activepieces checkout with turbo, then bundled into one self-contained file by the Activepieces CLI.

```bash
bash scripts/build.sh   # build, lint, mocked API tests, bundle -> dist/
```

## Support

Questions: [support@grades.com](mailto:support@grades.com). More integrations: [grades.com](https://www.grades.com).

## License

MIT
