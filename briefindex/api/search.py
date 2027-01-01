"""Transient full-text index. One corpus per request."""
from contextlib import closing
import re
import sqlite3

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="BriefIndex", docs_url="/api/search/docs", openapi_url="/api/search/schema")
STOP = set("a an the for to of it is and in on how do i what which can when who are we does our my with long".split())


class Document(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    body: str = Field(min_length=1, max_length=20000)


class Search(BaseModel):
    query: str = Field(min_length=1, max_length=160)
    documents: list[Document] = Field(min_length=1, max_length=12)
    match_all: bool = False


def passages(body):
    for paragraph in re.split(r'\n\s*\n', body.strip()):
        # Overlap long paragraphs to preserve phrases across boundaries.
        words = paragraph.split()
        for start in range(0, len(words), 110):
            yield " ".join(words[start:start + 130])
            if start + 130 >= len(words):
                break


@app.post("/api/search")
def search(request: Search):
    tokens = re.findall(r"[^\W_]+", request.query.lower())
    terms = list(dict.fromkeys(t for t in tokens if t not in STOP))
    if not terms:
        raise HTTPException(422, "Enter a topic or keyword.")
    joiner = " AND " if request.match_all else " OR "
    expression = joiner.join(f'"{word}"' for word in terms)
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("""CREATE VIRTUAL TABLE corpus USING fts5(
            doc UNINDEXED, part UNINDEXED, content, tokenize='porter unicode61')""")
        for idx, doc in enumerate(request.documents):
            db.executemany("INSERT INTO corpus VALUES (?, ?, ?)", (
                (idx, number, text) for number, text in enumerate(passages(doc.body), 1)
                if text
            ))
        rows = db.execute("""SELECT doc, part, content FROM corpus
            WHERE corpus MATCH ? ORDER BY bm25(corpus), rowid LIMIT 20""", (expression,))
        return {"terms": terms, "hits": [
            {"document": idx, "passage": number, "text": text}
            for idx, number, text in rows
        ]}
