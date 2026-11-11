import { useCallback, useEffect, useRef, useState, startTransition } from "react";
import {
  fetchDatasetData,
  fetchDatasetMetadata,
} from "../api/genderStatisticsDatasetChart";
import { buildChartModelFromPayload } from "../utils/datasetChartData";
import {
  getChartFilterVariables,
  getDefaultFilterSelections,
} from "../utils/datasetFilters";

const FILTER_DEBOUNCE_MS = 200;

const isAbortError = (err) =>
  err?.name === "AbortError" ||
  (err instanceof DOMException && err.name === "AbortError");

/**
 * @param {string} language - App language: "GE" | "EN"
 */
export function useGenderStatisticsDatasetChart(language) {
  const [selectedId, setSelectedId] = useState(null);
  const [chartModel, setChartModel] = useState(null);
  const [chartFilters, setChartFilters] = useState([]);
  const [filterSelections, setFilterSelections] = useState({});
  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState(null);
  const metadataRef = useRef(null);
  const filterVariablesRef = useRef([]);
  const filterSelectionsRef = useRef({});
  const selectedIdRef = useRef(null);
  const requestIdRef = useRef(0);
  const abortRef = useRef(/** @type {AbortController | null} */ (null));
  const filterDebounceRef = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));

  const abortInFlight = useCallback(() => {
    if (filterDebounceRef.current != null) {
      clearTimeout(filterDebounceRef.current);
      filterDebounceRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  useEffect(() => () => abortInFlight(), [abortInFlight]);

  const beginRequest = useCallback(() => {
    abortInFlight();
    const controller = new AbortController();
    abortRef.current = controller;
    requestIdRef.current += 1;
    return {
      requestId: requestIdRef.current,
      signal: controller.signal,
    };
  }, [abortInFlight]);

  const isCurrentRequest = useCallback(
    (requestId) => requestId === requestIdRef.current,
    [],
  );

  const loadChartWithFilters = useCallback(
    async (datasetId, selections, signal) => {
      const data = await fetchDatasetData(
        datasetId,
        language,
        filterVariablesRef.current,
        selections,
        signal,
      );
      return buildChartModelFromPayload({
        data,
        metadata: metadataRef.current,
      });
    },
    [language],
  );

  const loadDataset = useCallback(
    async (datasetId) => {
      if (!datasetId) return;

      const { requestId, signal } = beginRequest();
      selectedIdRef.current = datasetId;
      setSelectedId(datasetId);
      setLoading(true);
      setFilterLoading(false);
      setError(null);
      setChartModel(null);
      setChartFilters([]);
      setFilterSelections({});
      filterVariablesRef.current = [];
      filterSelectionsRef.current = {};

      try {
        const metadata = await fetchDatasetMetadata(datasetId, language, signal);
        if (!isCurrentRequest(requestId)) return;

        metadataRef.current = metadata;

        const variables = metadata?.metadata?.variables ?? [];
        const filters = getChartFilterVariables(variables);
        const defaults = getDefaultFilterSelections(filters);

        filterVariablesRef.current = filters;
        filterSelectionsRef.current = defaults;
        setChartFilters(filters);
        setFilterSelections(defaults);

        const model = await loadChartWithFilters(datasetId, defaults, signal);
        if (!isCurrentRequest(requestId)) return;

        setChartModel(model);
        setError(null);
      } catch (err) {
        if (!isCurrentRequest(requestId) || isAbortError(err)) return;
        setError(err instanceof Error ? err : new Error(String(err)));
        setChartModel(null);
        metadataRef.current = null;
      } finally {
        if (isCurrentRequest(requestId)) setLoading(false);
      }
    },
    [language, loadChartWithFilters, beginRequest, isCurrentRequest],
  );

  const updateFilter = useCallback(
    (code, value) => {
      const datasetId = selectedIdRef.current;
      if (!datasetId) return;

      const nextSelections = {
        ...filterSelectionsRef.current,
        [code]: value,
      };
      filterSelectionsRef.current = nextSelections;
      setFilterSelections(nextSelections);
      setFilterLoading(true);
      setError(null);

      if (filterDebounceRef.current != null) {
        clearTimeout(filterDebounceRef.current);
        filterDebounceRef.current = null;
      }

      // Drop in-flight responses immediately; debounce only the next fetch.
      abortRef.current?.abort();
      abortRef.current = null;
      requestIdRef.current += 1;

      filterDebounceRef.current = setTimeout(async () => {
        filterDebounceRef.current = null;
        const { requestId, signal } = beginRequest();

        try {
          const model = await loadChartWithFilters(
            datasetId,
            nextSelections,
            signal,
          );
          if (!isCurrentRequest(requestId)) return;

          startTransition(() => {
            setChartModel(model);
            setFilterLoading(false);
            setError(null);
          });
        } catch (err) {
          if (!isCurrentRequest(requestId) || isAbortError(err)) return;
          // Keep the last good chart visible; only surface the error.
          setError(err instanceof Error ? err : new Error(String(err)));
          setFilterLoading(false);
        }
      }, FILTER_DEBOUNCE_MS);
    },
    [loadChartWithFilters, beginRequest, isCurrentRequest],
  );

  const clearDataset = useCallback(() => {
    abortInFlight();
    requestIdRef.current += 1;
    selectedIdRef.current = null;
    setSelectedId(null);
    setChartModel(null);
    setChartFilters([]);
    setFilterSelections({});
    setError(null);
    setLoading(false);
    setFilterLoading(false);
    metadataRef.current = null;
    filterVariablesRef.current = [];
    filterSelectionsRef.current = {};
  }, [abortInFlight]);

  return {
    selectedId,
    chartModel,
    chartFilters,
    filterSelections,
    loading,
    filterLoading,
    error,
    loadDataset,
    updateFilter,
    clearDataset,
  };
}
