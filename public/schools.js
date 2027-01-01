// Keep the first API record for each campus, in source order.
const campuses = (records) => {
  const seen = new Set();
  const rows = [];
  for (const record of records) {
    const key = JSON.stringify([record.school, record.location]);
    if (seen.has(key)) continue;
    seen.add(key);
    const {school, location, nickname, mascot, conference} = record;
    rows.push({...record,
      state: location.split(',')[1]?.trim() || '',
      search: [school, location, nickname, mascot, conference]
          .join(' ').toLowerCase(),
    });
  }
  return rows;
};

const filterSchools = (schools, {query, conference, state, saved, sort}) => {
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = schools.filter((row) =>
    (!saved || saved.has(row.guid)) &&
    (!conference || conference === row.conference) &&
    (!state || state === row.state) &&
    words.every((word) => row.search.includes(word)));
  if (sort) {
    const direction = sort === 'az' ? 1 : -1;
    matches.sort((a, b) => direction * a.school.localeCompare(b.school, 'en'));
  }
  return matches;
};

if (typeof module !== 'undefined') {
  module.exports = {campuses, filterSchools};
}
