import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { LiveSessionRemindersService } from './live-session-reminders.service';

describe('LiveSessionRemindersService', () => {
  const prisma = { liveSession: { findMany: jest.fn(), update: jest.fn() } };
  const notifications = { notifyUser: jest.fn() };
  const service = new LiveSessionRemindersService(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('sends reminders to enrolled students and marks each session', async () => {
    const session = {
      id: 'session-1', title: 'Intro to Stellar', courseId: 'course-1',
      scheduledAt: new Date(Date.now() + 15 * 60_000), meetingUrl: 'https://meet.example',
      status: 'SCHEDULED', course: { title: 'Stellar Basics', enrollments: [{ student: { id: 'student-1' } }] },
    };
    prisma.liveSession.findMany.mockResolvedValue([session]);
    prisma.liveSession.update.mockResolvedValue({ ...session, reminderSent: true });

    await expect(service.handleUpcomingSessionReminders()).resolves.toEqual({
      sessionsProcessed: 1, notificationsSent: 1,
    });
    expect(notifications.notifyUser).toHaveBeenCalledWith(
      'student-1', expect.anything(), expect.stringContaining('Upcoming Live Session Reminder'),
      expect.stringContaining('Intro to Stellar'), expect.objectContaining({ sessionId: 'session-1' }),
    );
    expect(prisma.liveSession.update).toHaveBeenCalledWith({
      where: { id: 'session-1' }, data: { reminderSent: true },
    });
  });

  it('returns zero counts without sending notifications when no sessions are due', async () => {
    prisma.liveSession.findMany.mockResolvedValue([]);
    await expect(service.handleUpcomingSessionReminders()).resolves.toEqual({
      sessionsProcessed: 0, notificationsSent: 0,
    });
    expect(notifications.notifyUser).not.toHaveBeenCalled();
    expect(prisma.liveSession.update).not.toHaveBeenCalled();
  });

  it('continues after an individual notification delivery error and records the reminder check', async () => {
    const session = {
      id: 'session-2', title: 'Workshop', courseId: 'course-1', scheduledAt: new Date(),
      status: 'SCHEDULED', course: { title: 'Course', enrollments: [{ student: { id: 'student-2' } }] },
    };
    prisma.liveSession.findMany.mockResolvedValue([session]);
    notifications.notifyUser.mockRejectedValue(new Error('notification failure'));

    await expect(service.handleUpcomingSessionReminders()).resolves.toEqual({
      sessionsProcessed: 1, notificationsSent: 0,
    });
    expect(prisma.liveSession.update).toHaveBeenCalledWith({
      where: { id: 'session-2' }, data: { reminderSent: true },
    });
  });
});
