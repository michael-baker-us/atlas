import checklist from '../../data/country-checklist.json';

export const checklistVersion = checklist.version;
export const checklistReviewedOn = checklist.reviewedOn;
export const checklistSources = checklist.sources;
export const countryRegions = Object.entries(checklist.regions).map(([name, ids]) => ({ name, ids }));
export const checklistIds = new Set(countryRegions.flatMap(({ ids }) => ids));
export const checklistSize = checklistIds.size;
