"use strict";

const pageText = {
  en: {
    title: "Codebook",
    subtitle: "Codebook and validation record",
    eyebrow: "Methodology",
    summary: "Definitions, decision rules, examples, and the validation record used for the Sha Tin address-name corpus.",
    navExplorer: "Data Explorer",
    navCodebook: "Codebook",
    navReport: "Report"
  },
  zh: {
    title: "分類標準",
    subtitle: "分類標準與核驗紀錄",
    eyebrow: "研究方法",
    summary: "沙田地址名稱語料庫的類別定義、判定規則、例子及人工核驗紀錄。",
    navExplorer: "資料瀏覽",
    navCodebook: "分類標準",
    navReport: "報告"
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
const navExplorer = document.querySelector("[data-nav-explorer]");
const navCodebook = document.querySelector("[data-nav-codebook]");
const navReport = document.querySelector("[data-report-link]");

function applyLanguage() {
  const text = pageText[lang];
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
  document.querySelectorAll("[data-lang-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.langPanel !== lang;
  });
  title.textContent = text.title;
  subtitle.textContent = text.subtitle;
  eyebrow.textContent = text.eyebrow;
  summary.textContent = text.summary;
  navExplorer.textContent = text.navExplorer;
  navCodebook.textContent = text.navCodebook;
  navReport.textContent = text.navReport;
  navExplorer.href = `index.html${lang === "zh" ? "?lang=zh-Hant" : ""}`;
  navReport.href = `report.html${lang === "zh" ? "?lang=zh-Hant" : ""}`;
  current.textContent = lang === "en" ? "EN" : "繁中";
  other.textContent = lang === "en" ? "繁中" : "EN";
  toggle.setAttribute("aria-label", lang === "en" ? "切換至繁體中文" : "Switch to English");
  document.title = `ALS Name Atlas | ${text.title}`;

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
