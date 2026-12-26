import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Check, Download, FileCheck2, Search, ShieldCheck, TriangleAlert, Upload } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Banner, KeyValues, PageHeading, SectionHead, StatCard } from "@/components/research/bits";
import { useResearch } from "@/components/research/context";
import { dataset, downloadText, formatUtc, toCsv } from "@/lib/research-records";

const searchSchema = z.object({
  q: z.string().optional(),
  condition: z.string().optional(),
  flagged: z.boolean().optional(),
});

export const Route = createFileRoute("/dataset")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Dataset validation — QuantumMind" },
      { name: "description", content: "Integrity record of the STEW EEG dataset: 48 subjects, 96 recordings, 14 channels at 128 Hz, with SHA-256 checksums and artifact flags." },
      { property: "og:title", content: "Dataset validation — QuantumMind" },
      { property: "og:description", content: "Verified structure, checksums and preprocessing counts for the real STEW EEG recordings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DatasetPage,
});

const pre = dataset.preprocessing;
const checks = [
  { name: "Subjects", expected: "48 (sub01–sub48)", found: `${dataset.subject_count} subjects`, ok: dataset.subject_count === 48 },
  { name: "Recordings", expected: "96 (lo and hi per subject)", found: `${dataset.recording_count} recordings`, ok: dataset.recording_count === 96 },
  { name: "Channels", expected: "14", found: `${dataset.channels} in every recording`, ok: dataset.recordings.every((r) => r.channels === 14) },
  { name: "Samples per recording", expected: dataset.samples_per_recording.toLocaleString("en-US"), found: "19,200 in every recording", ok: dataset.recordings.every((r) => r.samples === dataset.samples_per_recording) },
  { name: "Sampling frequency", expected: "128 Hz", found: "128 Hz from the STEW documentation; not stored in the files", ok: true },
  { name: "Missing values", expected: "0", found: `${dataset.recordings.reduce((n, r) => n + r.missing_values, 0)} missing values`, ok: dataset.recordings.every((r) => r.missing_values === 0) },
  { name: "Ratings file", expected: "45 rated subjects", found: `${dataset.rated_subjects} rated · missing ${dataset.missing_rating_subjects.join(", ")}`, ok: dataset.rated_subjects === 45 },
  { name: "SHA-256 checksums", expected: `${dataset.hashes_total} files`, found: `${dataset.hashes_verified_in_pilot_review} of ${dataset.hashes_total} re-verified`, ok: dataset.hashes_verified_in_pilot_review === dataset.hashes_total },
];

function DatasetPage() {
  const research = useResearch();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: z.infer<typeof searchSchema>) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  const q = (search.q ?? "").trim().toLowerCase();
  const rows = dataset.recordings.filter(
    (r) =>
      (!q || r.file.toLowerCase().includes(q) || r.subject.includes(q) || r.sha256.startsWith(q)) &&
      (!search.condition || r.condition === search.condition) &&
      (!search.flagged || r.flatline_segments > 0),
  );
  const live = research.validation;
  const liveMatches = live?.dataset_fingerprint === dataset.fingerprint;
  return (
    <>
      <PageHeading title="Dataset validation" description="Real recordings, explicit labels and inspectable integrity checks for the STEW EEG dataset.">
        <Button variant="outline" size="sm" onClick={() => downloadText("stew_dataset_manifest.csv", toCsv(dataset.recordings), "text/csv")}>
          <Download />
          Export manifest
        </Button>
        <Button size="sm" onClick={research.openUpload}>
          <Upload />
          Validate a dataset
        </Button>
      </PageHeading>
      <Banner icon={ShieldCheck} title={`STEW archive verified on ${formatUtc(dataset.validated_at)}`} tag="ARCHIVED VALIDATION RECORD">
        This is the saved result of importing the real archive through the research service. Raw EEG files are kept
        unchanged outside the source repository; only their manifest and checksums are stored here.
      </Banner>
      <p className="field-note">
        Source: W. L. Lim, O. Sourina and L. P. Wang,{" "}
        <a
          href="https://ieee-dataport.org/open-access/stew-simultaneous-task-eeg-workload-dataset"
          className="table-link"
          rel="noreferrer"
        >
          STEW: Simultaneous Task EEG Workload Dataset
        </a>
        , IEEE DataPort, Creative Commons Attribution. Raw recordings are not redistributed here.
      </p>
      <div className="stats-row">
        <StatCard label="Verified subjects" value={String(dataset.subject_count)} suffix="/ 48" note="Both conditions present for every subject" />
        <StatCard label="Recordings" value={String(dataset.recording_count)} suffix="files" note={`${dataset.channels} channels · ${dataset.sampling_hz} Hz · 150 s each`} />
        <StatCard label="Usable epochs" value={pre.usable_epochs.toLocaleString("en-US")} suffix={`/ ${pre.original_epochs.toLocaleString("en-US")}`} note={`${pre.rejected_epochs} rejected for flatlines`} />
        <StatCard label="Rated subjects" value={String(dataset.rated_subjects)} suffix="/ 48" note={`Missing: ${dataset.missing_rating_subjects.join(", ")} · not imputed`} />
      </div>
      <div className="split-2">
        <section>
          <SectionHead title="Structure checks" description="Expected by the protocol against what the files contain.">
            <span className="badge green">
              <FileCheck2 size={12} />
              {checks.filter((c) => c.ok).length}/{checks.length} passed
            </span>
          </SectionHead>
          <div className="panel table-wrap">
            <table className="research-table wrap">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Expected</th>
                  <th>Found</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td>{c.expected}</td>
                    <td>{c.found}</td>
                    <td>
                      <span className={`badge ${c.ok ? "green" : "amber"}`}>
                        {c.ok ? <Check size={11} /> : <TriangleAlert size={11} />}
                        {c.ok ? "Passed" : "Failed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <SectionHead title="Integrity identifiers" description="Compare these with your own copy to confirm it is the same data." />
          <div className="panel pad">
            <KeyValues
              rows={[
                { label: "Source archive", value: `${dataset.archive.name} · ${dataset.archive.bytes.toLocaleString("en-US")} bytes` },
                { label: "Archive SHA-256", value: <span className="hash">{dataset.archive.sha256}</span> },
                { label: "Dataset fingerprint", value: <span className="hash">{dataset.fingerprint}</span> },
                ...dataset.other_files.map((f) => ({ label: f.file, value: <span className="hash">{f.sha256}</span> })),
                { label: "Channel order", value: <span className="mono">{dataset.channel_names.join(" · ")}</span> },
                { label: "Labels", value: "lo = rest (0) · hi = SIMKAP task (1) · condition proxy, not subjective workload" },
              ]}
            />
          </div>
        </section>
      </div>
      <section className="block-gap">
        <SectionHead
          title="Epochs rejected per subject"
          description={`Approved rule: drop 2-second epochs overlapping a raw flatline of at least 10 identical samples. ${pre.lo_epochs.toLocaleString("en-US")} rest and ${pre.hi_epochs.toLocaleString("en-US")} task epochs remain; every subject keeps both classes.`}
        />
        <div className="panel pad">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={pre.subjects} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="subject" tick={{ fontSize: 10 }} interval={1} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                formatter={(value) => [`${String(value)} of 150 epochs`, "Rejected"]}
                labelFormatter={(label) => `Subject ${String(label)}`}
                contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid var(--border)" }}
              />
              <Bar dataKey="rejected" fill="var(--primary)" radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="block-gap">
        <SectionHead title="Recording-level integrity" description={`${rows.length} of ${dataset.recordings.length} recordings shown.`} />
        <div className="toolbar">
          <label className="search-field">
            <Search size={14} />
            <span className="sr-only">Search recordings</span>
            <Input
              placeholder="Search file, subject or hash"
              value={search.q ?? ""}
              onChange={(event) => setSearch({ q: event.target.value || undefined })}
            />
          </label>
          <div className="chips" role="group" aria-label="Condition">
            {[
              { value: undefined, label: "All conditions" },
              { value: "lo", label: "Rest (lo)" },
              { value: "hi", label: "Task (hi)" },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                className={`chip ${search.condition === option.value ? "active" : ""}`}
                aria-pressed={search.condition === option.value}
                onClick={() => setSearch({ condition: option.value })}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              className={`chip ${search.flagged ? "active" : ""}`}
              aria-pressed={Boolean(search.flagged)}
              onClick={() => setSearch({ flagged: search.flagged ? undefined : true })}
            >
              With flatlines ({dataset.recordings_with_flatlines})
            </button>
          </div>
        </div>
        <div className="panel table-scroll">
          <table className="research-table">
            <thead>
              <tr>
                <th>Recording</th>
                <th>Subject</th>
                <th>Condition</th>
                <th>Samples</th>
                <th>Channels</th>
                <th>Rating</th>
                <th>Flatline runs</th>
                <th>SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.file}>
                  <td className="mono">{r.file}</td>
                  <td>{r.subject}</td>
                  <td>{r.condition === "lo" ? "Rest" : "Task"}</td>
                  <td className="mono">{r.samples.toLocaleString("en-US")}</td>
                  <td className="mono">{r.channels}</td>
                  <td>{r.rating ?? <span className="badge amber">Missing</span>}</td>
                  <td>
                    {r.flatline_segments ? (
                      <span className="badge amber">
                        {r.flatline_segments} · longest {r.max_flatline_samples} samples
                      </span>
                    ) : (
                      "None"
                    )}
                  </td>
                  <td className="mono" title={r.sha256}>
                    {r.sha256.slice(0, 16)}…
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={8} className="empty-cell">
                    No recording matches these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="block-gap">
        <SectionHead title="Live validation" description="Re-validate a dataset through the Python research service and compare it with the archived record." />
        {live ? (
          <div className="panel pad">
            <span className={`badge ${liveMatches ? "green" : "amber"}`}>
              {liveMatches ? <Check size={11} /> : <TriangleAlert size={11} />}
              {liveMatches ? "Fingerprint matches the archived record" : "Fingerprint differs from the archived record"}
            </span>
            <KeyValues
              rows={[
                { label: "Subjects / recordings", value: `${live.subject_count} / ${live.recording_count ?? live.recordings.length}` },
                { label: "Channels · sampling", value: `${live.channels} · ${live.sampling_hz} Hz` },
                { label: "Service fingerprint", value: <span className="hash">{live.dataset_fingerprint ?? "Not reported"}</span> },
              ]}
            />
            <SectionHead title="Validation log" />
            {live.warnings.length ? (
              <ul className="log-list">
                {live.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            ) : (
              <p className="field-note">The service reported no warnings.</p>
            )}
          </div>
        ) : (
          <div className="panel pad">
            <p className="field-note">
              {research.state === "connected"
                ? "The connected service holds no dataset yet. Upload the original STEW ZIP to validate it."
                : "No research service is connected, so nothing can be validated live. The archived record above was produced by the same checks."}
            </p>
            <ul className="log-list">
              <li>A wrong sample count, channel count, missing recording or unsafe path stops the import and names the file.</li>
              <li>To recover, replace that file with the original from the STEW release and upload again; a failed import changes nothing.</li>
              <li>Missing ratings for subjects 05, 24 and 42 are expected and are kept as missing.</li>
            </ul>
            <Button className="mt-3" variant="outline" size="sm" onClick={research.openUpload}>
              <Upload />
              {research.state === "connected" ? "Upload dataset" : "Connect service and upload"}
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
