import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RestoreService } from './restore.service';

describe('RestoreService', () => {
  const prisma = {
    courseRestoreJob: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
  };
  const service = new RestoreService(prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('reports invalid empty backup payloads before creating a restore job', () => {
    expect(service.validateBackupAgainstSchema([])).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'courses' }),
    ]));
  });

  it('returns restore job status and includes requester information', async () => {
    const job = { id: 'job-1', status: 'COMPLETED' };
    prisma.courseRestoreJob.findUnique.mockResolvedValue(job);
    await expect(service.getStatus('job-1')).resolves.toBe(job);
    expect(prisma.courseRestoreJob.findUnique).toHaveBeenCalledWith({
      where: { id: 'job-1' },
      include: { requester: { select: { id: true, name: true, email: true } } },
    });
  });

  it('throws when a restore job cannot be found', async () => {
    prisma.courseRestoreJob.findUnique.mockResolvedValue(null);
    await expect(service.getStatus('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
