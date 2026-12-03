/**
 * Shared pagination, sort whitelisting, and SQL LIKE escaping utilities.
 */

function escapeLikeString(str) {
  return String(str || '').replace(/([%_\\])/g, '\\$1');
}

function parsePagination(
  { page = 1, pageSize = 20, sort = null, dir = 'desc' } = {},
  {
    defaultPageSize = 20,
    maxPageSize = 100,
    defaultSort = 'id',
    allowedSorts = ['id'],
    defaultDir = 'DESC',
  } = {}
) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const requestedSize = parseInt(pageSize, 10) || defaultPageSize;
  const limit = Math.max(1, Math.min(maxPageSize, requestedSize));
  const offset = (pageNum - 1) * limit;

  const sortCol = allowedSorts.includes(sort) ? sort : defaultSort;
  const upperDir = String(dir || defaultDir).toUpperCase();
  const sortDir = upperDir === 'ASC' ? 'ASC' : 'DESC';

  return {
    page: pageNum,
    pageSize: limit,
    limit,
    offset,
    sort: sortCol,
    dir: sortDir,
  };
}

module.exports = {
  escapeLikeString,
  parsePagination,
};
