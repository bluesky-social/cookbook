import { Client, currentDatetimeString } from '@atproto/lex'
import { PasswordSession } from '@atproto/lex-password-session'
import * as dotenv from 'dotenv'
import { CronJob } from 'cron'
import * as app from './lexicons/app.js'

dotenv.config()

// Log in once with an app password. The session refreshes its own tokens, so
// the same client can be reused for every scheduled post.
const session = await PasswordSession.login({
  service: 'https://bsky.social',
  identifier: process.env.BLUESKY_USERNAME!,
  password: process.env.BLUESKY_PASSWORD!,
})
const client = new Client(session)

async function main() {
  await client.create(app.bsky.feed.post, {
    text: '🙂',
    createdAt: currentDatetimeString(),
  })
  console.log('Just posted!')
}

main()

// Run this on a cron job
const scheduleExpressionMinute = '* * * * *' // Run once every minute for testing
const scheduleExpression = '0 */3 * * *' // Run once every three hours in prod

const job = new CronJob(scheduleExpression, main) // change to scheduleExpressionMinute for testing

job.start()
