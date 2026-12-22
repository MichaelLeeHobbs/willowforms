# Demo server

A small [Hono](https://hono.dev) server that stores form documents and validates submissions with the same rules the browser runs. It shows the server half of [Submitting a form](../../README.md#submitting-a-form). It is not published, and the playground does not call it.

```bash
pnpm install
pnpm dev:server   # http://localhost:5181, restarts when its source changes
```

The command builds `@willowforms/core` first, so a fresh checkout needs nothing else.

| Variable                 | Default                       | What it sets                                |
| ------------------------ | ----------------------------- | ------------------------------------------- |
| `PORT`                   | `5181`                        | The port, on `127.0.0.1` only.              |
| `WILLOWFORMS_DEMO_STORE` | `apps/demo-server/forms.json` | The JSON file that holds every stored form. |

## Routes

| Route                        | What it does                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GET /api/forms`             | Lists the id and name of each stored form it can validate.                                                          |
| `GET /api/forms/:id`         | Returns one form document.                                                                                          |
| `PUT /api/forms/:id`         | Stores a form document. Refuses one that is invalid, whose id differs from the URL, or that it could not validate.  |
| `DELETE /api/forms/:id`      | Deletes a form.                                                                                                     |
| `POST /api/forms/:id/submit` | Validates a JSON object of answers across every step, and returns either the errors or the answers it would accept. |

## Replace before production

- **Access control.** There is none: anyone who can reach the port can read, change and delete every form. That is why it listens on `127.0.0.1`, allows only the playground's origins, and answers 403 to a request addressed to any name but `localhost` or `127.0.0.1`. To serve it behind another name, add the name to `OWN_NAMES` in `src/index.ts`.
- **Storage.** One JSON file, rewritten whole on each change, and safe for only one server process at a time. Use a database.
- **Submitted answers.** They are validated and returned, never stored. Save them, and decide who may read them.
- **Form context.** Every request gets the fixed context `{ user: { role: 'guest' } }`. Build it from the signed-in user on the server, never from the request body.
- **Expressions.** The server has no expression evaluator, so it refuses a form that needs one. Supply a sandboxed evaluator, as the [action contract](../../docs/spec/09-actions.md) and the [threat model](../../docs/THREAT_MODEL.md) describe.
- **Limits.** It caps a request at 1 MB and limits how deeply its JSON may nest, but not how often anyone may call it.
