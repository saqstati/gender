import { useEffect, useState } from "react";
import { fetchGenderStatisticsDatasets } from "../api/genderStatisticsDatasets";

/**
 * Fetches datasets for a statistics subcategory.
 *
 * @param {string | undefined} sectionId
 * @param {string} language - App language: "GE" | "EN"
 */
export function useGenderStatisticsDatasets(sectionId, language) {
  const requestKey = `${sectionId ?? ""}:${language}`;
  const [activeRequestKey, setActiveRequestKey] = useState(requestKey);
  const [byGroup, setByGroup] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [subcategoryName, setSubcategoryName] = useState("");
  const [loading, setLoading] = useState(Boolean(sectionId));
  const [error, setError] = useState(null);

  if (activeRequestKey !== requestKey) {
    setActiveRequestKey(requestKey);
    setByGroup(null);
    setDatasets([]);
    setSubcategoryName("");
    setError(null);
    setLoading(Boolean(sectionId));
  }

  useEffect(() => {
    if (!sectionId) return;

    let cancelled = false;

    fetchGenderStatisticsDatasets(sectionId, language)
      .then((result) => {
        if (cancelled) return;
        setByGroup(result.byGroup);
        setDatasets(result.datasets);
        setSubcategoryName(result.subcategoryName);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setByGroup(null);
        setDatasets([]);
        setSubcategoryName("");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sectionId, language]);

  return { byGroup, datasets, subcategoryName, loading, error };
}
