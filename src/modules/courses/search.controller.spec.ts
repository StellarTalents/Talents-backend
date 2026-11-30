import { SearchController } from './search.controller';
import { SearchService } from './search.service';

describe('SearchController', () => {
  const searchService = { autocomplete: jest.fn() };
  const controller = new SearchController(searchService as unknown as SearchService);

  beforeEach(() => jest.clearAllMocks());

  it('passes the query and requested limit to autocomplete', async () => {
    const suggestions = [{ id: 'course-1', title: 'NestJS' }];
    searchService.autocomplete.mockResolvedValue(suggestions);

    await expect(controller.autocomplete('nest', 7)).resolves.toBe(suggestions);
    expect(searchService.autocomplete).toHaveBeenCalledWith('nest', 7);
  });

  it('allows the service to apply its default limit when omitted', async () => {
    searchService.autocomplete.mockResolvedValue([]);
    await expect(controller.autocomplete('stellar')).resolves.toEqual([]);
    expect(searchService.autocomplete).toHaveBeenCalledWith('stellar', undefined);
  });
});
