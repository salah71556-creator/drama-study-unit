# The two Workers behind the site

- `study-books.js` → `https://study-books.salah-study.workers.dev` (the shelf, the PDFs, the videos)
- `study-ai.js` → `https://study-ai.salah-study.workers.dev` (the assistant)

## study-books: where the files live

Every book, cover and video is a plain file in this repo, served by GitHub Pages:

    books/files/<id>.pdf      the book
    books/files/<id>.jpg      its cover
    videos/files/<id>.mp4     a video

Cloudflare KV holds only the shelf list (`index`, `vindex`) and a copy of a file
for the hour after it is uploaded, while Pages publishes the commit.

They used to live in KV. KV allows 1,000 writes a day for the **whole account**,
shared with the assistant's counters, so a busy upload day could stop the shelf
from taking anything new. Reading from the repo costs no KV operation.

## study-books: the API

    GET    /                    health
    GET    /books               shelf list, ?subject=<name> filters it
    POST   /books               multipart: file, title, pages, cover, subject
    GET    /books/<id>          the PDF
    GET    /books/<id>/cover    the cover jpeg
    DELETE /books/<id>
    GET    /videos              video list, ?subject=<name> filters it
    POST   /videos              multipart: file, subject, title, section, duration
    GET    /videos/<id>         the mp4, byte ranges passed through

An upload commits the file to this repo with the `GH_TOKEN` secret and keeps a
one-hour KV copy so the book opens straight away. If the commit fails, the file
stays in KV for good, exactly as it used to work.

### Uploading needs the key

`POST /books`, `POST /videos` and `DELETE /books/<id>` want an `X-Upload-Key`
header matching the `UPLOAD_KEY` secret. The key is in the vault under
**Upload key (study site)**; fetch it with `tools vault write-file` and read it
inside the command, never print it:

    KEY=$(cat "$VAULT_PATH"); curl -X POST ... -H "X-Upload-Key: $KEY" -F file=@book.pdf ...

The site's own "+" tile cannot hold a key without publishing it, so a browser
upload from `https://salah71556-creator.github.io` still goes through without
one, at the same 24 MB but only three a day per address. Uploads with the key
get 25 a day and can delete.

`/tmp/<key>?n=<i>` (the scratch route for a file posted in parts) is still open.

## study-ai: the counters

`RateLimit` is a Durable Object, one per mode. It holds the same three counters
the assistant used to keep in KV (this address this hour, this address today,
everyone today) with the same limits in `LIMITS`, and costs no KV write, so
messages never eat the shelf's budget. It also cannot lose a count when two
messages arrive at once.

## Deploying

    curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/workers/scripts/study-books" \
      -H "Authorization: Bearer $CF_TOKEN" \
      -F "metadata=$META;type=application/json" \
      -F "worker.js=@worker/study-books.js;type=application/javascript+module;filename=worker.js"

Secret bindings survive a deploy that leaves them out, so `$META` only has to
list the KV namespace and the Durable Object. For study-ai it also carries the
migration that creates the class:

    "migrations": {"new_tag": "v1-rate", "new_sqlite_classes": ["RateLimit"]}
