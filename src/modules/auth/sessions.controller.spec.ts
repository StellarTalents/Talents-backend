import { GUARDS_METADATA } from '@nestjs/common/constants';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

describe('SessionsController', () => {
  const sessionsService = {
    listSessions: jest.fn(),
    revokeSession: jest.fn(),
    revokeAllExceptCurrent: jest.fn(),
  };
  let controller: SessionsController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new SessionsController(sessionsService as unknown as SessionsService);
  });

  it('lists sessions for the current user and token', async () => {
    const result = [{ id: 'session-1' }];
    sessionsService.listSessions.mockResolvedValue(result);

    await expect(controller.list('user-1', 'token-1')).resolves.toBe(result);
    expect(sessionsService.listSessions).toHaveBeenCalledWith('user-1', 'token-1');
  });

  it('revokes one owned session', async () => {
    sessionsService.revokeSession.mockResolvedValue({ revoked: true });

    await expect(controller.revoke('user-1', 'session-1')).resolves.toEqual({ revoked: true });
    expect(sessionsService.revokeSession).toHaveBeenCalledWith('user-1', 'session-1');
  });

  it('revokes every session except the current token', async () => {
    sessionsService.revokeAllExceptCurrent.mockResolvedValue({ count: 2 });

    await expect(controller.revokeAll('user-1', 'token-1')).resolves.toEqual({ count: 2 });
    expect(sessionsService.revokeAllExceptCurrent).toHaveBeenCalledWith('user-1', 'token-1');
  });

  it('requires JWT authentication', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, SessionsController)).toContain(JwtAuthGuard);
  });
});
