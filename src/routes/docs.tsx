import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/research/bits";
import { DEFAULT_DOC, docGroups, findDoc, researchDocs } from "@/lib/research-docs";
import { downloadText } from "@/lib/research-records";

const searchSchema = z.object({ doc: z.string().optional(), q: z.string().optional() });

export const Route = createFileRoute("/docs")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ doc: search.doc }),
  loader: async ({ deps }) => {
    const doc = findDoc(deps.doc);
    if (!doc) return { id: DEFAULT_DOC, text: "" };
    const loaded = await doc.load();
    return { id: doc.id, text: loaded.default };
  },
  head: () => ({
    meta: [
      { title: "Research documentation — QuantumMind" },
      { name: "description", content: "QuantumMind research documents: the frozen statistical analysis plan, methodology, dataset, model, evaluation and reproducibility reports, and the research scripts." },
      { property: "og:title", content: "Research documentation — QuantumMind" },
      { property: "og:description", content: "The frozen analysis plan, methodology and reproducibility documents of the QuantumMind study." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="error-note" role="alert">
      This document could not be loaded. {error instanceof Error ? error.message : ""}
    </div>
  ),
  notFoundComponent: () => <div className="error-note">Document not found.</div>,
  component: DocsPage,
});

function DocsPage() {
  const { id, text } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const doc = findDoc(id);
  const q = (search.q ?? "").trim().toLowerCase();
  const matches = researchDocs.filter((d) => !q || [d.title, d.file, d.summary, d.group].some((t) => t.toLowerCase().includes(q)));
  return (
    <>
      <PageHeading title="Research documentation" description="The tracked research documents and scripts, shown exactly as stored in the project.">
        {doc && (
          <Button variant="outline" size="sm" onClick={() => downloadText(doc.file.split("/").pop() ?? doc.file, text, "text/plain")}>
            <Download />
            Download this file
          </Button>
        )}
      </PageHeading>
      <div className="doc-layout">
        <nav className="doc-nav" aria-label="Documents">
          <label className="search-field">
            <Search size={14} />
            <span className="sr-only">Search documents</span>
            <Input
              placeholder="Search documents"
              value={search.q ?? ""}
              onChange={(event) => void navigate({ to: ".", search: (prev) => ({ ...prev, q: event.target.value || undefined }), replace: true })}
            />
          </label>
          {docGroups.map((group) => {
            const items = matches.filter((d) => d.group === group);
            if (!items.length) return null;
            return (
              <div key={group}>
                <p className="doc-group">{group}</p>
                {items.map((d) => (
                  <Link
                    key={d.id}
                    to="/docs"
                    search={(prev) => ({ ...prev, doc: d.id })}
                    className={`doc-link ${d.id === id ? "active" : ""}`}
                    aria-current={d.id === id ? "page" : undefined}
                  >
                    {d.title}
                  </Link>
                ))}
              </div>
            );
          })}
          {!matches.length && <p className="field-note">No document matches.</p>}
        </nav>
        <article className="doc-body">
          {doc && (
            <header className="doc-meta">
              <span className="mono">{doc.file}</span>
              <span>{doc.summary}</span>
            </header>
          )}
          {doc?.kind === "code" ? (
            <pre className="code-block">{text}</pre>
          ) : (
            <div className="prose">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  // The page already has its own h1, so document headings start one level down.
                  h1: ({ children }) => <h2 className="prose-h1">{children}</h2>,
                  h2: ({ children }) => <h3 className="prose-h2">{children}</h3>,
                  h3: ({ children }) => <h4 className="prose-h3">{children}</h4>,
                }}
              >
                {text}
              </ReactMarkdown>
            </div>
          )}
        </article>
      </div>
    </>
  );
}
