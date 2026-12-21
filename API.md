# Football Fan API for connectors

Football Fan's connected-apps API lets automation tools act for a fan who allows it.

## Connecting

- OAuth 2.0 authorization code with **PKCE (S256), required**.
- Authorize: `https://app.footballfanapp.com/connect` (`client_id`, `redirect_uri`, `response_type=code`,
  `scope`, `state`, `code_challenge`, `code_challenge_method=S256`). The fan signs in with an email code
  and taps Allow.
- Token: `POST https://api.footballfanapp.com/oauth/token` (`authorization_code` with `code_verifier`, and
  `refresh_token`). Access tokens last 1 hour; each refresh token works once and returns a new one.
- Discovery: `https://api.footballfanapp.com/.well-known/oauth-authorization-server`.
- Client IDs: a fan aged 16+ asks for one on Settings › Developers
  (`https://app.footballfanapp.com/settings/developers`); Football Fan approves it. Platforms can write to
  support@footballfanapp.com.
- Test call: `GET https://api.footballfanapp.com/v1/connect/me` returns the fan's `username`.

## Scopes

`posts.write`, `comments`, `stats.read`, `feed.read`, `social.write`, `wallet.read`, `wallet.spend`,
`purchases`, `play`, `ads`, `live`. No scope opens messages, follower lists or profile changes.

## Main routes

| Route | Scope | What it does |
|---|---|---|
| `POST /v1/uploads/from-url` `{url, kind: video\|image\|audio}` | `posts.write` | Fetches media from a public https link, returns `assetId` |
| `POST /v1/posts` `{type, caption, mediaAssetIds?, rightsDeclared, publishAt?, clientRequestId}` | `posts.write` | Publishes a post (`type`: text, photo, video, audio) |
| `PATCH /v1/posts/:id` `{caption}` | `posts.write` | Edits a caption |
| `DELETE /v1/posts/:id` | `posts.write` | Deletes a post |
| `POST /v1/posts/:id/comments` `{body, parentId?, clientRequestId}` | `comments` | Comments or replies |
| `DELETE /v1/comments/:id` | `comments` | Hides a comment on the fan's post |
| `GET /v1/posts/:id/stats` | `stats.read` | Views, likes, comments, shares, gifts |

## Triggers (polling)

Each returns `{ items: [...] }`, newest first, with stable `id`s: `{ id, at, postId, url, text, username, gift }`.

| Route | Scope | Items |
|---|---|---|
| `GET /v1/connect/events/posts` | `stats.read` | The fan's published posts |
| `GET /v1/connect/events/comments` | `comments` | Comments by other fans on the fan's posts |
| `GET /v1/connect/events/gifts` | `wallet.read` | Gifts on the fan's posts |

## Changes that wait for the fan

Some changes need the fan's OK first. The call returns **202** with
`{ "code": "confirm_in_app", "request": "<id>", "status": "pending", "expiresAt": "…" }`. Poll
`GET /v1/connect/requests/<id>` until `approved`, `declined` or `expired` (10 minutes). Once approved,
send exactly the same request again with the header `x-ffa-confirm: <id>`.
