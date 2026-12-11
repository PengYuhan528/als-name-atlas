"use strict";

const pageText = {
  en: {
    title: "From Sound to Meaning?",
    subtitle: "Learning report",
    eyebrow: "Learning report",
    summary: "A study of translation strategies in Sha Tin’s official bilingual address names.",
    explorer: "Data Explorer",
    codebook: "Codebook",
    report: "Report"
  },
  zh: {
    title: "由音到義？",
    subtitle: "學習報告",
    eyebrow: "學習報告",
    summary: "沙田官方雙語地址名稱翻譯策略研究。",
    explorer: "資料瀏覽",
    codebook: "分類標準",
    report: "報告"
  }
};

const params = new URLSearchParams(location.search);
let lang = params.get("lang") === "zh-Hant" ? "zh" : "en";

const toggle = document.querySelector("#languageToggle");
const current = document.querySelector(".language-current");
const other = document.querySelector(".language-other");
const title = document.querySelector("[data-page-title]");
const subtitle = document.querySelector("[data-page-subtitle]");
const eyebrow = document.querySelector("[data-page-eyebrow]");
const summary = document.querySelector("[data-page-summary]");
const explorerLink = document.querySelector("[data-explorer-link]");
const codebookLink = document.querySelector("[data-codebook-link]");
const reportLink = document.querySelector("[data-report-nav]");

function applyLanguage() {
  const text = pageText[lang];
  const suffix = lang === "zh" ? "?lang=zh-Hant" : "";
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
  document.querySelectorAll("[data-lang-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.langPanel !== lang;
  });
  title.textContent = text.title;
  subtitle.textContent = text.subtitle;
  eyebrow.textContent = text.eyebrow;
  summary.textContent = text.summary;
  explorerLink.textContent = text.explorer;
  codebookLink.textContent = text.codebook;
  reportLink.textContent = text.report;
  explorerLink.href = `index.html${suffix}`;
  codebookLink.href = `codebook.html${suffix}`;
  reportLink.href = `report.html${suffix}`;
  current.textContent = lang === "en" ? "EN" : "繁中";
  other.textContent = lang === "en" ? "繁中" : "EN";
  toggle.setAttribute("aria-label", lang === "en" ? "切換至繁體中文" : "Switch to English");
  document.title = `ALS Name Atlas | ${text.report}`;

  const nextParams = new URLSearchParams(location.search);
  if (lang === "zh") nextParams.set("lang", "zh-Hant");
  else nextParams.delete("lang");
  const query = nextParams.toString();
  history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash}`);
}

toggle.addEventListener("click", () => {
  lang = lang === "en" ? "zh" : "en";
  applyLanguage();
});

applyLanguage();
