import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { QuizSessionStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizSessionsService } from './quiz-sessions.service';

describe('QuizSessionsService', () => {
  const prisma = {
    lesson: { findUnique: jest.fn() },
    quizQuestion: { count: jest.fn() },
    quizSession: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() },
  };
  const attempts = { submitQuizAttempt: jest.fn() };
  const service = new QuizSessionsService(
    prisma as unknown as PrismaService,
    attempts as unknown as QuizAttemptsService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('starts a timed session for a lesson that has quiz questions', async () => {
    prisma.lesson.findUnique.mockResolvedValue({ id: 'lesson-1' });
    prisma.quizQuestion.count.mockResolvedValue(3);
    prisma.quizSession.create.mockImplementation(({ data }: any) => Promise.resolve({
      id: 'session-1', ...data, result: null, autoSubmitted: false,
    }));

    const session = await service.startSession('lesson-1', 'student-1', { durationMinutes: 5 });
    expect(session).toMatchObject({
      sessionId: 'session-1', lessonId: 'lesson-1', userId: 'student-1',
      status: QuizSessionStatus.IN_PROGRESS, durationSeconds: 300, isExpired: false,
    });
    expect(prisma.quizSession.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ lessonId: 'lesson-1', userId: 'student-1', durationSeconds: 300 }),
    });
  });

  it('rejects missing lessons and lessons without quiz questions', async () => {
    prisma.lesson.findUnique.mockResolvedValue(null);
    await expect(service.startSession('missing', 'student-1', {})).rejects.toBeInstanceOf(NotFoundException);

    prisma.lesson.findUnique.mockResolvedValue({ id: 'lesson-1' });
    prisma.quizQuestion.count.mockResolvedValue(0);
    await expect(service.startSession('lesson-1', 'student-1', {})).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.quizSession.create).not.toHaveBeenCalled();
  });

  it('prevents a different student from reading a session', async () => {
    prisma.quizSession.findUnique.mockResolvedValue({
      id: 'session-1', lessonId: 'lesson-1', userId: 'owner', startTime: new Date(),
      durationSeconds: 60, expiresAt: new Date(Date.now() + 60_000),
      status: QuizSessionStatus.IN_PROGRESS, result: null, autoSubmitted: false,
    });
    await expect(service.getSessionStatus('session-1', 'other'))
      .rejects.toBeInstanceOf(ForbiddenException);
  });
});
