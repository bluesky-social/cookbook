# Bluesky Bot Tutorial

This folder contains a starter template for creating a bot on Bluesky. In this example, the bot posts a smiley emoji on an automated schedule once every three hours.

It uses the [`@atproto/lex`](https://www.npmjs.com/package/@atproto/lex) SDK to log in with an app password and create post records.

## Set Up

You'll need Node.js 22+.

1. Install dependencies: `npm install`
2. Install and build the Lexicons the bot uses (`app.bsky.feed.post`): `npm run lex`
3. Make a copy of the example `.env` file by running: `cp example.env .env`. Set your username and password in `.env`. Use an [App Password](https://bsky.app/settings/app-passwords).

## Running the script
1. Run the bot locally: `npm start`. You should see a smiley emoji posted to your Bluesky account.
2. Modify `src/index.ts` however you like to make this bot your own! To use other record types or API methods, add their NSIDs to the `lex` script in `package.json` and run `npm run lex` again.

## Deploying your bot
1. You can deploy a simple bot for free or low cost on a variety of platforms. For example, check out [Heroku](https://devcenter.heroku.com/articles/github-integration) or [Fly.io](https://fly.io/docs/reference/fly-launch/).
