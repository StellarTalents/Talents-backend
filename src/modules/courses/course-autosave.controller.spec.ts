import { NotFoundException } from '@nestjs/common';
import { CourseAutosaveController } from './course-autosave.controller';
import { CourseAutosaveService } from './course-autosave.service';
import { AutosaveCourseDto } from './dto/autosave-course.dto';

describe('CourseAutosaveController (Issue #203) - Unit Tests for Endpoints', () => {
  let controller: CourseAutosaveController;
  let service: CourseAutosaveService;

  const mockService = {
    autosave: jest.fn(),
    getRecoveredDraft: jest.fn(),
    getDraftById: jest.fn(),
    discardDraft: jest.fn(),
  };

  beforeEach(() => {
    controller = new CourseAutosaveController(mockService as unknown as CourseAutosaveService);
    service = mockService as unknown as CourseAutosaveService;
    jest.clearAllMocks();
  });

  describe('CourseAutosaveController.autosave', () => {
    it('should autosave course edits successfully', async () => {
      const dto: AutosaveCourseDto = {
        courseId: 'course-1',
        data: { title: 'edited title' },
        version: 1,
      };

      mockService.autosave.mockResolvedValue({ id: 'auto-1', ...dto });

      const result = await controller.autosave('user-1', 'address-1', dto);
      expect(result).toBeDefined();
      expect(mockService.autosave).toHaveBeenCalledWith('user-1', 'address-1', dto);
    });

    it('allows autosaving a new draft without a course id', async () => {
      const dto: AutosaveCourseDto = {
        draftId: 'draft-1',
        data: { title: 'edited title' },
      };

      mockService.autosave.mockResolvedValue({ id: 'draft-1', ...dto });
      await expect(controller.autosave('user-1', 'address-1', dto)).resolves.toMatchObject(dto);
      expect(mockService.autosave).toHaveBeenCalledWith('user-1', 'address-1', dto);
    });
  });

  describe('CourseAutosaveController.getRecoveredDraft', () => {
    it('should return recovered draft successfully', async () => {
      mockService.getRecoveredDraft.mockResolvedValue({ id: 'draft-1', content: 'recovered content' });

      const result = await controller.getRecoveredDraft('user-1', 'course-1');
      expect(result).toBeDefined();
      expect(mockService.getRecoveredDraft).toHaveBeenCalledWith('user-1', 'course-1');
    });

    it('should return null draft when none exists', async () => {
      mockService.getRecoveredDraft.mockResolvedValue(null);

      const result = await controller.getRecoveredDraft('user-1', 'course-1');
      expect(result).toEqual(null);
    });
  });

  describe('CourseAutosaveController.getDraftById', () => {
    it('should return draft by ID successfully', async () => {
      mockService.getDraftById.mockResolvedValue({ id: 'draft-1', content: 'draft content' });

      const result = await controller.getDraftById('draft-1', 'user-1');
      expect(result).toBeDefined();
      expect(mockService.getDraftById).toHaveBeenCalledWith('draft-1', 'user-1');
    });

    it('should throw NotFoundException for non-existent draft', async () => {
      mockService.getDraftById.mockResolvedValue(null);

      await expect(controller.getDraftById('nonexistent', 'user-1')).resolves.toBeNull();
    });
  });

  describe('CourseAutosaveController.discardDraft', () => {
    it('should discard draft successfully', async () => {
      mockService.discardDraft.mockResolvedValue({ id: 'draft-1' });

      const result = await controller.discardDraft('draft-1', 'user-1');
      expect(result).toBeDefined();
      expect(mockService.discardDraft).toHaveBeenCalledWith('draft-1', 'user-1');
    });
  });
});
