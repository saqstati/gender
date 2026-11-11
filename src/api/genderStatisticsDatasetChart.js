import {
  buildDatasetDataUrl,
  buildDatasetMetadataUrl,
} from "../constants/genderStatistics";
import { buildDatasetFilterQueryString } from "../utils/datasetFilters";

/**
 * @param {string} url
 * @param {AbortSignal} [signal]
 */
async function fetchJson(url, signal) {
  const response = await fetch(url, signal ? { signal } : undefined);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  const json = await response.json();
  if (!json.success || !json.data) {
    throw new Error(json.message || "Invalid API response");
  }
  return json.data;
}

/**
 * @param {string} datasetId
 * @param {string} language - App language: "GE" | "EN"
 * @param {import("../utils/datasetFilters").DatasetFilterVariable[]} [filterVariables]
 * @param {Record<string, string>} [selections]
 * @param {AbortSignal} [signal]
 */
export function fetchDatasetData(
  datasetId,
  language,
  filterVariables = [],
  selections = {},
  signal,
) {
  const filterQuery = buildDatasetFilterQueryString(
    filterVariables,
    selections,
  );
  return fetchJson(
    buildDatasetDataUrl(datasetId, language, filterQuery),
    signal,
  );
}

/**
 * @param {string} datasetId
 * @param {string} language - App language: "GE" | "EN"
 * @param {AbortSignal} [signal]
 */
export function fetchDatasetMetadata(datasetId, language, signal) {
  return fetchJson(buildDatasetMetadataUrl(datasetId, language), signal);
}

/**
 * @param {string} datasetId
 * @param {string} language
 * @param {import("../utils/datasetFilters").DatasetFilterVariable[]} [filterVariables]
 * @param {Record<string, string>} [selections]
 * @param {AbortSignal} [signal]
 */
export async function fetchDatasetChartPayload(
  datasetId,
  language,
  filterVariables = [],
  selections = {},
  signal,
) {
  const [data, metadata] = await Promise.all([
    fetchDatasetData(datasetId, language, filterVariables, selections, signal),
    fetchDatasetMetadata(datasetId, language, signal),
  ]);
  return { data, metadata };
}
