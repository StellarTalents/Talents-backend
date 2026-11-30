import { BadRequestException } from '@nestjs/common';
import { RevenueReportService } from './revenue-report.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EnrollmentStatus } from '@prisma/client';

describe('RevenueReportService', () => {
  const prisma = {
    user: { findUnique: jest.fn() },
    course: { findUnique: jest.fn() },
    enrollment: { findMany: jest.fn() },
  };
  const service = new RevenueReportService(prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('aggregates enrollment payments by course and instructor', async () => {
    prisma.enrollment.findMany.mockResolvedValue([
      {
        amountPaid: 100,
        course: {
          id: 'course-1', title: 'Learning', instructorAddress: 'GADDR',
          platformFeePercent: 10, instructor: { id: 'instructor-1', name: 'Ari' },
        },
      },
      {
        amountPaid: 50,
        course: {
          id: 'course-1', title: 'Learning', instructorAddress: 'GADDR',
          platformFeePercent: 10, instructor: { id: 'instructor-1', name: 'Ari' },
        },
      },
    ] as any);

    const report = await service.generate({} as any);

    expect(prisma.enrollment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: { not: EnrollmentStatus.REFUNDED } },
    }));
    expect(report.platformTotals).toEqual({
      enrollmentCount: 2, grossRevenue: 150, platformFee: 15, instructorNet: 135,
    });
    expect(report.byCourse[0]).toMatchObject({ courseId: 'course-1', enrollmentCount: 2 });
    expect(report.byInstructor[0]).toMatchObject({ instructorAddress: 'GADDR', courseCount: 1 });
  });

  it('rejects invalid and incomplete date ranges before querying enrollments', async () => {
    await expect(service.generate({ startDate: '2024-02-01', endDate: '2024-01-01' } as any))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(service.generate({ startDate: 'not-a-date', endDate: '2024-02-01' } as any))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(service.generate({ startDate: '2024-01-01' } as any))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.enrollment.findMany).not.toHaveBeenCalled();
  });

  it('includes a properly escaped CSV export when requested', async () => {
    prisma.enrollment.findMany.mockResolvedValue([{
      amountPaid: 12.5,
      course: {
        id: 'course-1', title: 'Course, One', instructorAddress: 'GADDR',
        platformFeePercent: 0, instructor: { id: 'instructor-1', name: 'Ari' },
      },
    }] as any);

    const report = await service.generate({ format: 'csv' } as any);
    expect((report as any).csv).toContain('"Course, One"');
    expect((report as any).csv).toContain('course-1');
  });
});
