import { parsePagination, buildPaginatedResult } from '../../src/utils/pagination';

describe('Pagination utils', () => {
  it('defaults to page 1 / pageSize 20 when unspecified', () => {
    expect(parsePagination({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('parses valid page and pageSize values', () => {
    expect(parsePagination({ page: '3', pageSize: '50' })).toEqual({ page: 3, pageSize: 50 });
  });

  it('clamps pageSize to a maximum of 100', () => {
    expect(parsePagination({ pageSize: '500' })).toEqual({ page: 1, pageSize: 100 });
  });

  it('clamps page to a minimum of 1', () => {
    expect(parsePagination({ page: '-5' })).toEqual({ page: 1, pageSize: 20 });
  });

  it('falls back to defaults on garbage input', () => {
    expect(parsePagination({ page: 'abc', pageSize: 'xyz' })).toEqual({ page: 1, pageSize: 20 });
  });

  it('builds a correct paginated result envelope', () => {
    const result = buildPaginatedResult([1, 2, 3], 45, { page: 2, pageSize: 20 });
    expect(result).toEqual({
      data: [1, 2, 3],
      pagination: { page: 2, pageSize: 20, total: 45, totalPages: 3 },
    });
  });
});
