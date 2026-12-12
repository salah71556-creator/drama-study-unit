# study-books worker

The Cloudflare Worker behind the book shelf and the videos:
`https://study-books.salah-study.workers.dev`

## Where the files live

Every book, cover and video is a plain file in this repo, served by GitHub Pages:

    books/files/<id>.pdf      the book
    books/files/<id>.jpg      its cover
    videos/files/<id>.mp4     a video

Cloudflare KV holds only the shelf list (`index`, `vindex`) and a copy of a file
for the hour after it is uploaded, while Pages publishes the commit.

They used to live in KV. KV allows 1,000 writes a day for the **whole account**,
shared with the assistant's rate counter, so a busy upload day could stop the
shelf from taking anything new. Reading from the repo costs no KV operation.

## The API (unchanged)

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

## Deploying

    curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/workers/scripts/study-books" \
      -H "Authorization: Bearer $CF_TOKEN" \
      -F "metadata=$META;type=application/json" \
      -F "worker.js=@worker/study-books.js;type=application/javascript+module;filename=worker.js"

`$META` must list both bindings: the `BOOKS` KV namespace
(`e5f4cddfd13848f28ab4ac2a01c4cdec`) and the `GH_TOKEN` secret. A deploy that
leaves out the secret drops it, and uploads then stay in KV instead of the repo.
