/** Static pages for model showdowns: the /showdowns grid and one page each. */
import { escapeHtml as esc, longDate } from "./format";
import { showdownPath, showdownRows, type Showdown } from "../../src/showdowns";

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
<p><a href="/benchmarks#showdowns">← All benchmarks and showdowns</a></p>`;
}

export const SHOWDOWN_PAGE_JS = `<script>document.querySelector("[data-showdown-video]")?.addEventListener("play",function(){window.litellmTrack&&window.litellmTrack("Showdown Video Played",{showdown:document.querySelector("main").dataset.pageId})},{once:true})</script>`;

const HUB_CSS = `${COLUMN_CSS}main{gap:0;padding-top:72px}.sd-intro{margin-top:16px;font-size:17px;color:var(--muted)}.sd-posts{list-style:none;margin-top:56px;display:grid;gap:44px}.sd-posts time{display:block;font-size:13px;color:var(--muted);letter-spacing:.02em}.sd-posts a{display:inline-block;margin-top:4px;font-size:24px;line-height:1.25;font-weight:600;letter-spacing:-.015em;color:var(--fg)}.sd-posts a:hover{color:var(--accent);text-decoration:none}.sd-posts p{margin-top:6px;font-size:16px;color:var(--fg2)}`;

/** The /showdowns page: a plain list of posts, newest first, each a title link with a short description. */
export function showdownHubBody(list: Showdown[]): string {
  return `<style>${HUB_CSS}</style><h1>Showdowns</h1>
<p class="sd-intro">Experiments we run on new models. Each one has a video and the results.</p>
<ul class="sd-posts">${list
    .map(
      (s) =>
        `<li><time datetime="${esc(s.date)}">${longDate(s.date)}</time><a href="${showdownPath(s.slug)}" data-showdown="${esc(s.slug)}">${esc(s.title)}</a><p>${esc(s.blurb)}</p></li>`,
    )
    .join("")}</ul>`;
}

export const SHOWDOWN_HUB_JS = `<script>document.querySelectorAll("[data-showdown]").forEach(function(a){a.addEventListener("click",function(){window.litellmTrack&&window.litellmTrack("Showdown Opened",{showdown:a.dataset.showdown})})})</script>`;

/** Showdowns in the server-rendered /benchmarks page: one titled table each, linked to its own page. */
export function showdownList(list: Showdown[]): string {
  if (!list.length) return "";
  return `<section id="showdowns"><h2>Model showdowns</h2><p>Experiments LiteLLM runs on new models. Single runs, each with a video. <a href="/showdowns">All showdowns</a>.</p>${list
    .map(
      (s) =>
        `<section><h3><a href="${showdownPath(s.slug)}">${esc(s.title)}</a> · <time datetime="${esc(s.date)}">${longDate(s.date)}</time></h3><p>${esc(s.blurb)}</p><table><thead><tr><th>Model</th>${s.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${showdownRows(s)
          .map((r) => `<tr><td>${esc(r.model)}</td>${r.cells.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></section>`,
    )
    .join("")}</section>`;
}
