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

Posting, editing captions, deleting posts and comments run straight away. If Football Fan set your
app up to ask first, each change waits for you to tap **Allow** in the Football Fan app. The step
waits up to a minute; if you don't allow it in time, run the step again.

## Examples

### 1. Publish a text post

Add a **Football Fan** node and set:

| Parameter | Value |
|---|---|
| Resource | Post |
| Operation | Publish |
| Caption | `Matchday! Who's your man of the match?` |

Output (shortened):

```json
{
  "id": "8f0c2b7e-4a1d-4c55-9e2f-6b1a0d3c9e41",
  "type": "text",
  "status": "published",
  "caption": "Matchday! Who's your man of the match?",
  "counts": { "likes": 0, "comments": 0, "saves": 0, "views": 0 }
}
```

To post a video instead, open **Additional Fields** and add **Media URL** (a public https link),
**Media Type** `Video` and **I Made This or Have the Rights to Share It** switched on. Add
**Publish At** to schedule it (5 minutes to 30 days ahead).

### 2. Thank every fan who comments on your posts

1. **Football Fan Trigger** with **Event** `New Comment on My Posts`. Each new comment comes out as:

   ```json
   {
     "id": "c41e9a20-7b3f-4f0e-8d6a-2e5b9c1f7a33",
     "at": "2026-12-30T18:04:11.000Z",
     "postId": "8f0c2b7e-4a1d-4c55-9e2f-6b1a0d3c9e41",
     "url": "https://footballfanapp.com/p/8f0c2b7e-4a1d-4c55-9e2f-6b1a0d3c9e41",
     "text": "Saka, no question",
     "username": "gunner_jess",
     "gift": null
   }
   ```

2. **Football Fan** node, connected to the trigger:

   | Parameter | Value |
   |---|---|
   | Resource | Comment |
   | Operation | Create |
   | Post Name or ID | Expression: `{{ $json.postId }}` |
   | Text | Expression: `Thanks @{{ $json.username }}!` |
   | Options › Reply To Comment Name or ID | Expression: `{{ $json.id }}` |

   The output is the new reply, with its own `id`.

## API

The nodes use Football Fan's connected-apps API (OAuth 2.0 with PKCE) at `https://api.footballfanapp.com`:

| Route | What it does |
|---|---|
| `POST /v1/uploads/from-url` | Fetches media from a public https link |
| `POST /v1/posts` | Publishes a post |
| `PATCH /v1/posts/:id` | Edits a caption |
| `DELETE /v1/posts/:id` | Deletes a post |
| `POST /v1/posts/:id/comments` | Comments or replies |
| `DELETE /v1/comments/:id` | Hides a comment on your post |
| `GET /v1/posts/:id/stats` | Gets a post's stats |
| `GET /v1/connect/events/posts`, `/comments`, `/gifts` | Trigger polling |

Full details: [API.md on GitHub](https://github.com/ffa-v2/n8n-nodes-football-fan/blob/main/API.md).

## Compatibility

Tested with n8n 2.x.

## Licence

[MIT](LICENSE)
