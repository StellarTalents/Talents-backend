import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard, ROLES_KEY } from '../../common/guards/roles.guard';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { UserRole } from '@prisma/client';

describe('CoursesController', () => {
  let controller: CoursesController;
  let service: jest.Mocked<CoursesService>;

  const mockService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    removePrerequisite: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new CoursesController(mockService as unknown as CoursesService);
    service = mockService as unknown as jest.Mocked<CoursesService>;
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('delegates to service.create with the dto', async () => {
      const dto = { title: 'Course' } as any;
      const expected = { id: '1', ...dto };
      mockService.create.mockResolvedValue(expected);

      await expect(controller.create('instructor-1', 'GADDR', dto)).resolves.toBe(expected);
      expect(mockService.create).toHaveBeenCalledWith('instructor-1', 'GADDR', dto);
    });
  });

  describe('findAll', () => {
    it('delegates to service.findAll', async () => {
      const expected = [{ id: '1' }];
      mockService.findAll.mockResolvedValue(expected as any);

      const query = { page: 2, limit: 10 } as any;
      await expect(controller.findAll(query)).resolves.toBe(expected);
      expect(mockService.findAll).toHaveBeenCalledWith({ ...query, status: 'ACTIVE' });
    });
  });

  describe('findOne', () => {
    it('delegates to service.findOne with the id', async () => {
      const expected = { id: '1' };
      mockService.findOne.mockResolvedValue(expected as any);

      await expect(controller.findOne('1')).resolves.toBe(expected);
      expect(mockService.findOne).toHaveBeenCalledWith('1');
    });
  });

  describe('update', () => {
    it('delegates to service.update with the id and dto', async () => {
      const dto = { title: 'Updated' } as any;
      const expected = { id: '1', ...dto };
      mockService.update.mockResolvedValue(expected as any);

      await expect(controller.update('1', 'instructor-1', dto)).resolves.toBe(expected);
      expect(mockService.update).toHaveBeenCalledWith('1', 'instructor-1', dto);
    });
  });

  describe('removePrerequisite', () => {
    it('delegates to service.removePrerequisite with both course ids', async () => {
      const expected = { courseId: '1', prerequisiteId: '2' };
      mockService.removePrerequisite.mockResolvedValue(expected as any);

      await expect(controller.removePrerequisite('1', '2')).resolves.toBe(expected);
      expect(mockService.removePrerequisite).toHaveBeenCalledWith('1', '2');
    });
  });

  describe('guard and role wiring', () => {
    const reflector = new Reflector();

    it('applies authentication and role guards to the create route', () => {
      const guards = Reflect.getMetadata(GUARDS_METADATA, CoursesController.prototype.create) || [];
      expect(guards).toEqual([JwtAuthGuard, RolesGuard]);
    });

    it('declares instructor roles on the create route', () => {
      const roles = reflector.get<string[]>(ROLES_KEY, CoursesController.prototype.create);
      expect(roles).toEqual([UserRole.INSTRUCTOR, UserRole.ADMIN]);
    });
  });
});
