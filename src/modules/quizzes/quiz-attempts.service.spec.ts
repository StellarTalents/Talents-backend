import { BadRequestException, NotFoundException } from '@nestjs/common';
import { QuestionType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuizAttemptsService } from './quiz-attempts.service';

describe('QuizAttemptsService', () => {
  const prisma = {
    lesson: { findUnique: jest.fn() },
    quizQuestion: { findMany: jest.fn() },
    quizAttempt: { create: jest.fn(), findMany: jest.fn() },
  };
  const service = new QuizAttemptsService(prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('scores submitted answers from the lesson question bank and persists the result', async () => {
    prisma.lesson.findUnique.mockResolvedValue({ id: 'lesson-1' });
    prisma.quizQuestion.findMany.mockResolvedValue([{
      id: 'q1', question: '2 + 2?', type: QuestionType.SINGLE_CHOICE,
      correctAnswer: [1], points: 2, explanation: 'Four', position: 0,
    }] as any);
    prisma.quizAttempt.create.mockResolvedValue({ id: 'attempt-1', attemptedAt: new Date('2025-01-01T00:00:00.000Z') });

    const result = await service.submitQuizAttempt('lesson-1', {
      answers: [{ questionId: 'q1', answer: [1] }], passThreshold: 70,
    }, 'student-1');

    expect(result).toMatchObject({
      attemptId: 'attempt-1', lessonId: 'lesson-1', totalQuestions: 1,
      totalPointsPossible: 2, totalPointsEarned: 2, scorePercentage: 100, passed: true,
    });
    expect(prisma.quizAttempt.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ lessonId: 'lesson-1', studentId: 'student-1', score: 100, passed: true }),
    });
  });

  it('rejects missing lessons, empty quizzes, and answers outside the lesson', async () => {
    prisma.lesson.findUnique.mockResolvedValue(null);
    await expect(service.submitQuizAttempt('missing', { answers: [] }, 'student-1'))
      .rejects.toBeInstanceOf(NotFoundException);

    prisma.lesson.findUnique.mockResolvedValue({ id: 'lesson-1' });
    prisma.quizQuestion.findMany.mockResolvedValue([]);
    await expect(service.submitQuizAttempt('lesson-1', { answers: [] }, 'student-1'))
      .rejects.toBeInstanceOf(BadRequestException);

    prisma.quizQuestion.findMany.mockResolvedValue([{ id: 'q1', correctAnswer: [], points: 1 }] as any);
    await expect(service.submitQuizAttempt('lesson-1', {
      answers: [{ questionId: 'q2', answer: [0] }],
    }, 'student-1')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.quizAttempt.create).not.toHaveBeenCalled();
  });

  it('returns attempt history in descending attempt time order', async () => {
    const history = [{ id: 'attempt-2' }, { id: 'attempt-1' }];
    prisma.quizAttempt.findMany.mockResolvedValue(history);
    await expect(service.getAttemptHistory('student-1', 'lesson-1')).resolves.toBe(history);
    expect(prisma.quizAttempt.findMany).toHaveBeenCalledWith({
      where: { studentId: 'student-1', lessonId: 'lesson-1' },
      orderBy: { attemptedAt: 'desc' },
    });
  });
});
