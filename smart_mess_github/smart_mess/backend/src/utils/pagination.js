/**
 * Builds consistent pagination query options and response metadata.
 */
function parsePagination(query, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const page  = Math.max(1, Number(query.page)  || defaults.page);
  const limit = Math.min(
    defaults.maxLimit,
    Math.max(1, Number(query.limit) || defaults.limit)
  );
  return { page, limit, skip: (page - 1) * limit };
}

function paginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    pages:   Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
}

module.exports = { parsePagination, paginationMeta };
