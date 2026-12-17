import { useCallback, useEffect, useMemo, useState } from 'react';
import { atlasAssets, expandCities } from './places';
import type { CityRow, Place } from './places';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isNumberTuple(value: unknown, length: number) {
  return Array.isArray(value) && value.length === length && value.every(Number.isFinite);
}

function isCountries(value: unknown): value is Place[] {
  return Array.isArray(value) && value.every((place: unknown) =>
    isRecord(place) && typeof place.id === 'string' && typeof place.name === 'string' &&
    typeof place.label === 'string' && typeof place.continent === 'string' &&
    isStringList(place.aliases) && isNumberTuple(place.center, 2) && isNumberTuple(place.bounds, 4));
}

function isCityRows(value: unknown): value is CityRow[] {
  return Array.isArray(value) && value.every((row: unknown) => Array.isArray(row) &&
    (row.length === 7 || row.length === 8) && Number.isSafeInteger(row[0]) &&
    typeof row[1] === 'string' && typeof row[2] === 'string' && typeof row[3] === 'string' &&
    Number.isFinite(row[4]) && Number.isFinite(row[5]) && Number.isInteger(row[6]) &&
    (row.length === 7 || isStringList(row[7])));
}

function useAsset<T>(file: string, attempt: number, valid: (value: unknown) => value is T) {
  const [result, setResult] = useState<{ attempt: number; value?: T }>();
  useEffect(() => {
    if (!attempt) return;
    const controller = new AbortController();
    fetch(`${atlasAssets}${file}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load ${file}`);
        return response.json() as Promise<unknown>;
      })
      .then((value) => {
        if (!valid(value)) throw new Error(`Invalid catalogue asset ${file}`);
        if (!controller.signal.aborted) setResult({ attempt, value });
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ attempt }); });
    return () => controller.abort();
  }, [attempt, file, valid]);

  return {
    value: result?.attempt === attempt ? result.value : undefined,
    status: !attempt ? 'idle' : result?.attempt !== attempt ? 'loading' : result.value ? 'ready' : 'error',
  } as const;
}

export function useCatalogue() {
  const [countryAttempt, setCountryAttempt] = useState(1);
  const [cityAttempt, setCityAttempt] = useState(0);
  const countryAsset = useAsset('catalog.json', countryAttempt, isCountries);
  const cityAsset = useAsset('cities.json', cityAttempt, isCityRows);
  const countries = useMemo(() => new Map(countryAsset.value?.map((place) => [place.id, place])), [countryAsset.value]);
  const expanded = useMemo(() => {
    if (!cityAsset.value || !countries.size) return { cities: [] };
    if (cityAsset.value.some((row) => !countries.has(row[2]))) return { cities: [], invalid: true };
    return { cities: expandCities(cityAsset.value, countries) };
  }, [cityAsset.value, countries]);
  const requestCities = useCallback(() => setCityAttempt((count) => count || 1), []);

  return {
    countries, catalogue: countryAsset.value, countryStatus: countryAsset.status,
    cities: expanded.cities, cityStatus: expanded.invalid ? 'error' as const : cityAsset.status, requestCities,
    retryCountries: () => setCountryAttempt((count) => count + 1),
    retryCities: () => setCityAttempt((count) => count + 1),
  };
}
