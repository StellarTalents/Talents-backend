import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ReportTargetType, ReportStatus } from '@prisma/client';
import { ReportsService } from './reports.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('ReportsService', () => {
  const prisma = {
    user: { findUnique: jest.fn() },
    course: { findUnique: jest.fn() },
    discussionComment: { findUnique: jest.fn() },
    abuseReport: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };
  const service = new ReportsService(prisma as unknown as PrismaService);
  const dto = {
    targetType: ReportTargetType.COURSE,
    targetId: 'course-1',
    category: 'SPAM',
    description: 'Misleading course details',
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue({ id: 'reporter-1' });
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1' });
    prisma.abuseReport.findFirst.mockResolvedValue(null);
  });

  it('validates the reporter and target before creating an abuse report', async () => {
    const created = { id: 'report-1', reporterId: 'reporter-1', ...dto };
    prisma.abuseReport.create.mockResolvedValue(created);

    await expect(service.create('reporter-1', dto)).resolves.toBe(created);
    expect(prisma.course.findUnique).toHaveBeenCalledWith({ where: { id: 'course-1' } });
    expect(prisma.abuseReport.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      reporterId: 'reporter-1', targetType: ReportTargetType.COURSE, targetId: 'course-1',
    }) });
  });

  it('rejects missing reporters, targets, and duplicate open reports', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(service.create('missing', dto)).rejects.toBeInstanceOf(NotFoundException);

    prisma.user.findUnique.mockResolvedValue({ id: 'reporter-1' });
    prisma.course.findUnique.mockResolvedValue(null);
    await expect(service.create('reporter-1', dto)).rejects.toBeInstanceOf(NotFoundException);

    prisma.course.findUnique.mockResolvedValue({ id: 'course-1' });
    prisma.abuseReport.findFirst.mockResolvedValue({ id: 'existing', status: ReportStatus.PENDING });
    await expect(service.create('reporter-1', dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.abuseReport.create).not.toHaveBeenCalled();
  });

  it('prevents a user from reporting their own profile', async () => {
    const profile = { ...dto, targetType: ReportTargetType.PROFILE, targetId: 'reporter-1' };
    await expect(service.create('reporter-1', profile)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.abuseReport.create).not.toHaveBeenCalled();
  });
});
