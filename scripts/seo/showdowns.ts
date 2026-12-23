/** Static pages for model showdowns: one page each, listed on /benchmarks. */
import { escapeHtml as esc, longDate } from "./format";
import { showdownPath, type Showdown } from "../../src/showdowns";

const COLUMN_CSS = `main{max-width:calc(680px + 2*var(--page-gutter))}`;

export function showdownBody(s: Showdown): string {
  return `<style>${COLUMN_CSS}.sd-date{font-size:13px;color:var(--muted)}.sd-date a{color:var(--muted)}main{gap:28px;padding-top:56px}</style><p class="sd-date"><a href="/benchmarks#showdowns">Benchmarks</a> · <time datetime="${esc(s.date)}">${longDate(s.date)}</time></p>
<h1>${esc(s.title)}</h1>
<p class="answer">${esc(s.summary)}</p>
<figure><video controls playsinline preload="metadata" poster="${esc(s.poster)}" src="${esc(s.video)}" data-showdown-video style="width:100%;aspect-ratio:16/9;border-radius:8px;background:#000"></video><figcaption>${esc(s.videoCaption)}</figcaption></figure>
<section><h2>Results</h2>
<div class="tbl"><table><caption>${esc(s.title)} results, run by LiteLLM on ${longDate(s.date)}. Finish time in seconds, or the distance where the car stopped.</caption><thead><tr><th>Model</th>${s.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${s.rows
    .map((r) => `<tr><td>${esc(r.model)}</td>${r.cells.map((c) => `<td class="n">${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div></section>
<section><h2>What each model did</h2><ul>${s.rows.map((r) => `<li><strong>${esc(r.model)}</strong>: ${esc(r.note)}</li>`).join("")}</ul></section>
<section><h2>How it ran</h2><p>${esc(s.method)}</p></section>
<p><a href="/benchmarks#showdowns">← All benchmarks</a></p>`;
}

export const SHOWDOWN_PAGE_JS = `<script>document.querySelector("[data-showdown-video]")?.addEventListener("play",function(){window.litellmTrack&&window.litellmTrack("Showdown Video Played",{showdown:document.querySelector("main").dataset.pageId})},{once:true})</script>`;

/** Every showdown as a titled link in the server-rendered /benchmarks page, newest first. */
export function showdownList(list: Showdown[]): string {
  if (!list.length) return "";
  return `<section id="showdowns"><h2>Model showdowns</h2><p>Single-run experiments LiteLLM runs on new models, each with a video and results.</p><ul>${list
    .map(
      (s) =>
        `<li><a href="${showdownPath(s.slug)}">${esc(s.title)}</a> · <time datetime="${esc(s.date)}">${longDate(s.date)}</time>: ${esc(s.blurb)}</li>`,
    )
    .join("")}</ul></section>`;
}
