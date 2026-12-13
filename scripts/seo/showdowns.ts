/** Static pages for model showdowns: the /showdowns grid and one page each. */
import { escapeHtml as esc, longDate } from "./format";
import { showdownPath, type Showdown } from "../../src/showdowns";

export function showdownBody(s: Showdown): string {
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>›</span><a href="/showdowns">Showdowns</a><span>›</span><span>${esc(s.title)}</span></nav>
<h1>${esc(s.title)}</h1>
<p class="answer">${esc(s.summary)}</p>
<figure><video controls playsinline preload="metadata" poster="${esc(s.poster)}" src="${esc(s.video)}" data-showdown-video style="width:100%;aspect-ratio:16/9;border-radius:8px;background:#000"></video><figcaption>${esc(s.videoCaption)}</figcaption></figure>
<section><h2>Results</h2>
<div class="tbl"><table><caption>${esc(s.title)} results, run by LiteLLM on ${longDate(s.date)}. Finish time in seconds, or the distance where the car stopped.</caption><thead><tr><th>Model</th>${s.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${s.rows
    .map((r) => `<tr><td>${esc(r.model)}</td>${r.cells.map((c) => `<td class="n">${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div></section>
<section><h2>What each model did</h2><ul>${s.rows.map((r) => `<li><strong>${esc(r.model)}</strong>: ${esc(r.note)}</li>`).join("")}</ul></section>
<section><h2>How it ran</h2><p>${esc(s.method)}</p></section>
<p><a href="/showdowns">All showdowns</a></p>`;
}

export const SHOWDOWN_PAGE_JS = `<script>document.querySelector("[data-showdown-video]")?.addEventListener("play",function(){window.litellmTrack&&window.litellmTrack("Showdown Video Played",{showdown:document.querySelector("main").dataset.pageId})},{once:true})</script>`;

const HUB_CSS = `.sd-grid{list-style:none;padding:0;margin:28px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px}.sd-card{display:block;color:var(--fg);border:1px solid var(--rule);border-radius:12px;overflow:hidden;background:var(--card-bg);transition:border-color .15s,transform .15s}.sd-card:hover{text-decoration:none;border-color:var(--accent);transform:translateY(-2px)}.sd-card img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#000}.sd-card div{display:grid;gap:6px;padding:16px}.sd-card strong{font-size:17px;font-weight:600}.sd-card small{font-size:13px;color:var(--muted)}.sd-card p{margin:0;font-size:14px;line-height:1.5;color:var(--fg2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}`;

/** The /showdowns page: a grid of cards, newest first, each opening its showdown. */
export function showdownHubBody(list: Showdown[]): string {
  return `<style>${HUB_CSS}</style><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>›</span><span>Showdowns</span></nav>
<h1>Model showdowns</h1>
<p class="answer">Experiments LiteLLM runs on new models, each with a video and the results.</p>
<ul class="sd-grid">${list
    .map(
      (s) =>
        `<li><a class="sd-card" href="${showdownPath(s.slug)}" data-showdown="${esc(s.slug)}"><img src="${esc(s.poster)}" alt="" loading="lazy"><div><strong>${esc(s.title)}</strong><small>${longDate(s.date)} · ${s.rows.length} models</small><p>${esc(s.summary)}</p></div></a></li>`,
    )
    .join("")}</ul>`;
}

export const SHOWDOWN_HUB_JS = `<script>document.querySelectorAll("[data-showdown]").forEach(function(a){a.addEventListener("click",function(){window.litellmTrack&&window.litellmTrack("Showdown Opened",{showdown:a.dataset.showdown})})})</script>`;

/** The one link to /showdowns in the server-rendered /benchmarks page. */
export function showdownList(list: Showdown[]): string {
  if (!list.length) return "";
  return `<section><h2>Model showdowns</h2><p><a href="/showdowns">Model showdowns</a>: experiments LiteLLM runs on new models, each with a video and results.</p></section>`;
}
