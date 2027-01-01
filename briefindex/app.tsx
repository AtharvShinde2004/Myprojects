import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  FileText,
  Plus,
  Search,
  Trash2,
  Copy,
  Bookmark,
  RotateCcw,
} from "lucide-react";
type Doc = { title: string; body: string };
type Hit = { document: number; passage: number; text: string };
const samples: Doc[] = [
  {
    title: "Returns handbook",
    body: "Customers can request a refund within 14 days of delivery. Include the order ID and a photo of the item.\n\nRefunds take 5 to 7 business days after inspection. Payments return to the original payment method.\n\nCustom orders are eligible for replacement only if damaged.",
  },
  {
    title: "Shipping guide",
    body: "Standard delivery takes 3 to 5 business days. Express orders placed before noon arrive the next working day.\n\nIf a package arrives damaged, contact support within 48 hours. Send photos of the packaging and shipping label.",
  },
  {
    title: "Support playbook",
    body: "Escalate refund delays to the finance team after 7 business days. Attach the payment reference and the original ticket.\n\nFor damaged goods, offer a replacement first. Record the batch number for the warehouse team.\n\nThe support desk is open from 9 AM until 6 PM IST, Monday through Saturday.",
  },
];
function App() {
  const [docs, set] = useState<Doc[]>(
    () => JSON.parse(localStorage.getItem("library") ?? "null") ?? samples,
  );
  const [q, query] = useState("refund"),
    [all, toggle] = useState(false),
    [hits, results] = useState<Hit[]>([]),
    [status, note] = useState(""),
    [label, title] = useState(""),
    [body, write] = useState(""),
    [terms, words] = useState<string[]>([]),
    [pins, pin] = useState<string[]>([]),
    [copied, copy] = useState("");
  const modal = useRef<HTMLDialogElement>(null),
    version = useRef(0);
  async function run(text = q, strict = all, source = docs) {
    const id = ++version.current;
    results([]);
    title(text);
    note("Searching…");
    if (!source.length) {
      note("Add a document to start searching.");
      return;
    }
    try {
      const r = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: text,
          match_all: strict,
          documents: source,
        }),
      });
      const data = await r.json();
      if (id !== version.current) return;
      if (!r.ok)
        throw Error(
          typeof data.detail === "string"
            ? data.detail
            : "Check document and query limits.",
        );
      results(data.hits);
      words(data.terms);
      note(
        data.hits.length
          ? ""
          : "No passages found. Try a shorter query or match any term.",
      );
    } catch (e) {
      if (id === version.current) note((e as Error).message);
    }
  }
  useEffect(() => {
    run();
  }, []);
  function update(next: Doc[]) {
    localStorage.setItem("library", JSON.stringify(next));
    set(next);
    pin([]);
    copy("");
    run(q, all, next);
  }
  const [name, rename] = useState("");
  function highlight(text: string) {
    return text
      .split(new RegExp("(" + terms.join("|") + ")", "ig"))
      .map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece));
  }
  return (
    <>
      <header>
        <b>
          <BookOpen /> BriefIndex
        </b>
        <a href="https://github.com/AtharvShinde2004/Myprojects/tree/main/briefindex">
          View source ↗
        </a>
      </header>
      <main>
        <aside>
          <h2>
            Library <small>{docs.length}/12</small>
          </h2>
          {docs.map((doc, i) => (
            <details key={i + doc.title}>
              <summary>
                <FileText size={16} />
                {doc.title}
              </summary>
              <p>{doc.body}</p>
              <button
                onClick={() => {
                  if (confirm("Remove this document?"))
                    update(docs.filter((_, j) => j !== i));
                }}
              >
                <Trash2 size={14} /> Remove
              </button>
            </details>
          ))}
          <button
            className="add"
            disabled={docs.length >= 12}
            onClick={() => modal.current?.showModal()}
          >
            <Plus size={16} /> Add document
          </button>
          <button
            onClick={() => {
              if (confirm("Replace library with sample documents?"))
                update(samples);
            }}
          >
            <RotateCcw size={14} /> Restore samples
          </button>
          <p>
            Saved in this browser. Each search sends the library to a temporary
            server index. Use non-sensitive text.
          </p>
          {pins.length > 0 && (
            <a
              download="citations.txt"
              href={
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(pins.join("\n\n"))
              }
            >
              Download {pins.length} saved citations ↓
            </a>
          )}
        </aside>
        <section>
          <small>DOCUMENT SEARCH</small>
          <h1>Find the passage.</h1>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              run();
            }}
          >
            <Search />
            <input
              aria-label="Search library"
              placeholder="Search your library"
              required
              maxLength={160}
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            <button>Search</button>
          </form>
          <div className="filters">
            <label>
              <input
                type="checkbox"
                checked={all}
                onChange={(e) => {
                  toggle(e.target.checked);
                  run(q, e.target.checked);
                }}
              />{" "}
              Match all terms
            </label>
            {["delivery", "damaged goods", "refund"].map((x) => (
              <button
                key={x}
                onClick={() => {
                  query(x);
                  run(x);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <h2 aria-live="polite">
            {status ||
              hits.length +
                (hits.length === 1 ? " result for “" : " results for “") +
                label +
                "”"}
          </h2>
          {hits.map((h) => {
            const source = docs[h.document].title + " · §" + h.passage,
              cite = "“" + h.text + "” — " + source,
              saved = pins.includes(cite);
            return (
              <article key={h.document + "-" + h.passage}>
                <small>
                  <FileText size={15} /> {source}
                </small>
                <p>{highlight(h.text)}</p>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(cite);
                      copy(cite);
                    } catch {
                      prompt("Copy citation", cite);
                    }
                  }}
                >
                  <Copy size={15} />
                  {copied === cite ? "Copied" : "Copy citation"}
                </button>
                <button
                  aria-pressed={saved}
                  onClick={() =>
                    pin(
                      saved ? pins.filter((p) => p !== cite) : [...pins, cite],
                    )
                  }
                >
                  <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
                  {saved ? "Saved" : "Save"}
                </button>
              </article>
            );
          })}
          <footer>Ranked by SQLite FTS5 · BM25 · Up to 20 passages</footer>
        </section>
      </main>
      <dialog ref={modal}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update([...docs, { title: name.trim(), body: body.trim() }]);
            rename("");
            write("");
            modal.current?.close();
          }}
        >
          <h2>Add document</h2>
          <label>
            Title
            <input
              required
              maxLength={80}
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <label>
            Paste plain text
            <textarea
              required
              maxLength={20000}
              value={body}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <p>
            {body.length.toLocaleString()} / 20,000 characters · Use a blank
            line between passages. Library changes clear saved citations.
          </p>
          <button type="button" onClick={() => modal.current?.close()}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={
              !name.trim() ||
              !body.trim() ||
              docs.some((d) => d.title === name.trim())
            }
          >
            Add to library
          </button>
          {docs.some((d) => d.title === name.trim()) && (
            <p>Choose a unique title.</p>
          )}
        </form>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
