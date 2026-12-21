# n8n-nodes-football-fan

n8n nodes for [Football Fan](https://footballfanapp.com), the football app where fans play, post and earn.

- **Football Fan Trigger:** starts a workflow when you publish a post, a fan comments on one of your
  posts, or a fan sends you a gift.
- **Football Fan:** publish a post (text, photo, video or audio, now or scheduled), edit a caption,
  delete a post, comment or reply, hide a comment on your post, or get a post's stats.

## Installation

In n8n, open **Settings › Community nodes**, choose **Install** and enter `n8n-nodes-football-fan`.
See n8n's [community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. On the Football Fan website, open **Settings › Developers** and ask for an app (fans aged 16 and
   over). Use your n8n's return address: `https://<your n8n>/rest/oauth2-credential/callback`.
2. Once Football Fan approves the app, create a **Football Fan OAuth2 API** credential in n8n with the
   client ID and secret, and choose **Connect**.

Football Fan shares only what you allow on its permission screen. You can disconnect at any time in
**Settings › Connected apps**.

## Allowing changes

Some changes (for example deleting a post) ask you to tap **Allow** in the Football Fan app first.
The step waits up to a minute for you; if you don't allow it in time, run the step again.

## API

See [API.md](API.md) for the routes these nodes use.

## Compatibility

Tested with n8n 2.x.

## Licence

[MIT](LICENSE)
