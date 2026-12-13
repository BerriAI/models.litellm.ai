/** Static page per model showdown, plus the list shown on /benchmarks. */
import { escapeHtml as esc, longDate } from "./format";
import { showdownPath, type Showdown } from "../../src/showdowns";

export function showdownBody(s: Showdown): string {
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>›</span><a href="/benchmarks">Benchmarks</a><span>›</span><span>${esc(s.title)}</span></nav>
<h1>${esc(s.title)}</h1>
<p class="answer">${esc(s.summary)}</p>
<figure><video controls playsinline preload="metadata" poster="${esc(s.poster)}" src="${esc(s.video)}" data-showdown-video style="width:100%;aspect-ratio:16/9;border-radius:8px;background:#000"></video><figcaption>${esc(s.videoCaption)}</figcaption></figure>
<section><h2>Results</h2>
<div class="tbl"><table><caption>${esc(s.title)} results, run by LiteLLM on ${longDate(s.date)}. Finish time in seconds, or the distance where the car stopped.</caption><thead><tr><th>Model</th>${s.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${s.rows
    .map((r) => `<tr><td>${esc(r.model)}</td>${r.cells.map((c) => `<td class="n">${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div></section>
<section><h2>What each model did</h2><ul>${s.rows.map((r) => `<li><strong>${esc(r.model)}</strong>: ${esc(r.note)}</li>`).join("")}</ul></section>
<section><h2>How it ran</h2><p>${esc(s.method)}</p></section>
<p><a href="/benchmarks">All benchmarks and showdowns</a></p>`;
}

export const SHOWDOWN_PAGE_JS = `<script>document.querySelector("[data-showdown-video]")?.addEventListener("play",function(){window.litellmTrack&&window.litellmTrack("Showdown Video Played",{showdown:document.querySelector("main").dataset.pageId})},{once:true})</script>`;

export function showdownList(list: Showdown[]): string {
  if (!list.length) return "";
  return `<section><h2>Model showdowns</h2><p>One-off experiments LiteLLM runs on new models. Each links to its video and results.</p><ul>${list
    .map((s) => `<li><a href="${showdownPath(s.slug)}">${esc(s.title)}</a> (${longDate(s.date)}): ${esc(s.summary)}</li>`)
    .join("")}</ul></section>`;
}
