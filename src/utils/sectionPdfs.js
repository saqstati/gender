/**
 * PDF folders under assets/pdf. Each maps to a statistics section id
 * (e.g. gender-demography → demography/).
 *
 * GE: *_GEO.pdf
 * EN: *_ENG.pdf
 */
export const SECTION_PDF_SLUGS = [
  "demography", // gender-demography — Population_GEO.pdf / Population_ENG.pdf
  "health", // Health_GEO.pdf / Health_ENG.pdf
  "education", // Education_GEO.pdf / Education_ENG.pdf
  "social-protection", // Social_Protection_GEO.pdf / Social_Protection_ENG.pdf
  "households", // Households_GEO.pdf / Households_ENG.pdf
  "employment", // Employment_GEO.pdf / Employment_ENG.pdf
  "income", // Income_and_Expenditure_GEO.pdf / Income_and_Expenditure_ENG.pdf
  "ict", // ICT_GEO.pdf / ICT_ENG.pdf
  "business", // Business_GEO.pdf / Business_ENG.pdf
  "agriculture", // Agriculture_GEO.pdf / Agriculture_ENG.pdf
  "crime", // Crime_GEO.pdf / Crime_ENG.pdf
  "power", // Government_GEO.pdf / Government_ENG.pdf
  "sport", // Sport_GEO.pdf / Sport_ENG.pdf
];

const sectionPdfModules = import.meta.glob("../assets/pdf/*/*.pdf", {
  eager: true,
  query: "?url",
  import: "default",
});

/** @type {Record<string, { url: string; basename: string }[]>} */
const pdfsBySection = {};

for (const [path, url] of Object.entries(sectionPdfModules)) {
  const match = path.match(/\/pdf\/([^/]+)\/([^/]+)\.pdf$/i);
  if (!match) continue;
  const [, slug, basename] = match;
  if (!pdfsBySection[slug]) pdfsBySection[slug] = [];
  pdfsBySection[slug].push({ url, basename });
}

for (const items of Object.values(pdfsBySection)) {
  items.sort((a, b) =>
    a.basename.localeCompare(b.basename, undefined, { numeric: true }),
  );
}

/**
 * English PDFs end with "_ENG" before .pdf (e.g. Population_ENG.pdf),
 * Georgian ones with "_GEO" (e.g. Population_GEO.pdf).
 * @param {string} basename
 */
function isEnglishPdfBasename(basename) {
  return /_ENG$/i.test(basename);
}

/**
 * @param {string} sectionId e.g. gender-employment
 * @param {string} [language] App language: "GE" | "EN"
 * @returns {boolean}
 */
export function hasSectionPdfs(sectionId, language = "GE") {
  return getSectionPdfUrls(sectionId, language).length > 0;
}

/**
 * @param {string} sectionId e.g. gender-employment
 * @param {string} [language] App language: "GE" | "EN"
 * @returns {string[]}
 */
export function getSectionPdfUrls(sectionId, language = "GE") {
  const slug = sectionId.replace(/^gender-/, "");
  const items = pdfsBySection[slug] ?? [];
  const useEnglish = language === "EN";

  return items
    .filter((item) =>
      useEnglish
        ? isEnglishPdfBasename(item.basename)
        : !isEnglishPdfBasename(item.basename),
    )
    .map((item) => item.url);
}

/**
 * Opens language-appropriate PDFs for a statistics section in new tabs.
 * @param {string} sectionId
 * @param {string} [language]
 */
export function openSectionPdfs(sectionId, language = "GE") {
  const urls = getSectionPdfUrls(sectionId, language);
  const url = urls[0];
  if (url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
