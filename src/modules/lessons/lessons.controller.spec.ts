import { LessonsController } from './lessons.controller';
import { LessonsService } from './lessons.service';
import { DripScheduleService } from './drip-schedule.service';

describe('LessonsController', () => {
  const lessons = {
    findLesson: jest.fn(),
    createModule: jest.fn(),
    createLesson: jest.fn(),
    markLessonComplete: jest.fn(),
  };
  const drip = { validateLessonAccess: jest.fn() };
  const controller = new LessonsController(
    lessons as unknown as LessonsService,
    drip as unknown as DripScheduleService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('checks the drip schedule before returning lesson content', async () => {
    const lesson = { id: 'lesson-1' };
    lessons.findLesson.mockResolvedValue(lesson);

    await expect(controller.findOne('lesson-1', 'student-1')).resolves.toBe(lesson);
    expect(drip.validateLessonAccess).toHaveBeenCalledWith('student-1', 'lesson-1');
    expect(lessons.findLesson).toHaveBeenCalledWith('lesson-1');
  });

  it('creates a module from the DTO and authenticated instructor', async () => {
    const dto = { courseId: 'course-1', title: 'Module 1', position: 0 };
    const instructor = { id: 'instructor-1', role: 'INSTRUCTOR' };
    lessons.createModule.mockResolvedValue({ id: 'module-1' });

    await expect(controller.createModule(dto as any, instructor)).resolves.toEqual({ id: 'module-1' });
    expect(lessons.createModule).toHaveBeenCalledWith('course-1', 'Module 1', 0, instructor);
  });

  it('records lesson completion using the authenticated student and enrollment', async () => {
    const result = { completed: true };
    lessons.markLessonComplete.mockResolvedValue(result);

    await expect(controller.markComplete('lesson-1', 'student-1', {
      enrollmentId: 'enrollment-1', watchedSecs: 300,
    })).resolves.toBe(result);
    expect(lessons.markLessonComplete).toHaveBeenCalledWith(
      'student-1', 'enrollment-1', 'lesson-1', 300,
    );
  });
});
