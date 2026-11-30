import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ImpersonationController } from './impersonation.controller';
import { ImpersonationService } from './impersonation.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StartImpersonationDto } from './dto/start-impersonation.dto';

describe('ImpersonationController (Issue #407) - Unit Tests for Endpoints', () => {
  let controller: ImpersonationController;
  let service: ImpersonationService;

  const mockPrisma = {
    impersonation: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockService = {
    startImpersonation: jest.fn(),
    getAuditTrail: jest.fn(),
    verifySession: jest.fn(),
    endSession: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImpersonationController,
        { provide: ImpersonationService, useValue: mockService },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    controller = module.get<ImpersonationController>(ImpersonationController);
    service = module.get<ImpersonationService>(ImpersonationService);
    jest.clearAllMocks();
  });

  describe('ImpersonationController.startImpersonation', () => {
    it('should start impersonation successfully with valid admin and dto', async () => {
      const dto: StartImpersonationDto = {
        targetUserId: 'user-1',
        durationSeconds: 1800,
      };

      mockService.startImpersonation.mockResolvedValue({ id: 'session-1', ...dto });

      const result = await controller.startImpersonation('admin-1', dto);
      expect(result).toBeDefined();
      expect(mockService.startImpersonation).toHaveBeenCalledWith('admin-1', dto);
    });

    it('propagates service validation errors', async () => {
      const dto: StartImpersonationDto = {
        targetUserId: 'user-1',
        durationSeconds: 30,
      };
      mockService.startImpersonation.mockRejectedValue(new BadRequestException('Invalid duration'));

      await expect(controller.startImpersonation('admin-1', dto)).rejects.toThrow(BadRequestException);
    });

    it('propagates authorization errors from the service', async () => {
      const dto: StartImpersonationDto = {
        targetUserId: 'user-1',
        durationSeconds: 1800,
      };
      mockService.startImpersonation.mockRejectedValue(new ForbiddenException('Only admin users'));

      await expect(controller.startImpersonation('student-1', dto)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('ImpersonationController.getAuditTrail', () => {
    it('should return audit trail with pagination', async () => {
      mockService.getAuditTrail.mockResolvedValue({
        data: [
          { id: 'log-1', action: 'start', userId: 'admin-1' },
          { id: 'log-2', action: 'end', userId: 'admin-1' },
        ],
        total: 2,
        page: 1,
        limit: 10,
      });

      const result = await controller.getAuditTrail({ page: 1, limit: 10 });
      expect(result).toBeDefined();
      expect(result.data).toHaveLength(2);
    });

    it('should return empty list when no audits exist', async () => {
      mockService.getAuditTrail.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 });

      const result = await controller.getAuditTrail({ page: 1, limit: 10 });
      expect(result.data).toEqual([]);
    });
  });

  describe('ImpersonationController.verifySession', () => {
    it('should verify active session', async () => {
      mockService.verifySession.mockResolvedValue({ id: 'session-1', active: true });

      const result = await controller.verifySession('session-1');
      expect(result).toBeDefined();
      expect(mockService.verifySession).toHaveBeenCalledWith('session-1');
    });

    it('returns null when the session does not exist', async () => {
      mockService.verifySession.mockResolvedValue(null);

      await expect(controller.verifySession('nonexistent')).resolves.toBeNull();
    });
  });

  describe('ImpersonationController.endSession', () => {
    it('should end session successfully', async () => {
      mockService.endSession.mockResolvedValue({ id: 'session-1', ended: true });

      const result = await controller.endSession('session-1', 'admin-1');
      expect(result).toBeDefined();
      expect(mockService.endSession).toHaveBeenCalledWith('session-1', 'admin-1');
    });

    it('returns null when the session does not exist', async () => {
      mockService.endSession.mockResolvedValue(null);

      await expect(controller.endSession('nonexistent', 'admin-1')).resolves.toBeNull();
    });
  });
});
