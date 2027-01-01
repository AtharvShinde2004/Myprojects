# BriefIndex

[Search the demo library](https://briefindex-atharv.vercel.app) · React / TypeScript / Python / FastAPI / SQLite

Search “damaged goods”, enable Match all terms and save the matching passage. Add a plain text document to test your own corpus. Export selected citations before changing the library.

## Retrieval design

POST /api/search accepts a query, documents and optional match_all flag.

    {"query":"refund","documents":[{"title":"Policy","body":"Refunds take five days."}]}

The server splits paragraphs into 130-word windows with a 20-word overlap. A per-request SQLite FTS5 index uses English Porter stemming and BM25 ranking. Tokens are quoted before building the MATCH expression, which is bound as a SQL parameter. Responses contain verbatim passage text with normalized whitespace, zero-based document indexes and one-based passage numbers. Results are capped at 20. Highlights show literal matches, so stemmed variants may be unmarked.

This is lexical retrieval. It does not generate answers or use a paid model. Each search sends up to 12 documents of 20,000 characters each to the API. The database closes at request end. The library persists in browser storage, while saved citations last until a library edit or reload. Use sample or non-sensitive material. Large collections would need persistent indexes and access controls.

## Run

Use Node 24 and Python 3.12 with SQLite FTS5. In this directory run npm ci, npm run check and npm run build. Activate a virtual environment, run pip install -r requirements.txt httpx==0.28.1 and python -m unittest. Use npx vercel dev for the combined app. Deploy this folder as the Vercel project root. No API keys required.
