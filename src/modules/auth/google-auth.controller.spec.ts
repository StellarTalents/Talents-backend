import { GUARDS_METADATA } from '@nestjs/common/constants';
import { GoogleAuthController } from './google-auth.controller';
import { GoogleAuthService } from './google-auth.service';
import { GoogleAuthGuard } from './google-auth.guard';

describe('GoogleAuthController', () => {
  const googleAuth = {
    login: jest.fn(),
    loginWithIdToken: jest.fn(),
  };
  let controller: GoogleAuthController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new GoogleAuthController(googleAuth as unknown as GoogleAuthService);
  });

  it('starts OAuth through the Google guard', () => {
    expect(controller.start()).toBeUndefined();
    expect(Reflect.getMetadata(GUARDS_METADATA, GoogleAuthController.prototype.start)).toContain(GoogleAuthGuard);
  });

  it('passes the callback identity and request metadata to login', async () => {
    const user = { id: 'user-1' } as any;
    const request = { user, headers: { 'user-agent': 'unit-test' }, ip: '127.0.0.1' } as any;
    const result = { accessToken: 'access-token' };
    googleAuth.login.mockResolvedValue(result);

    await expect(controller.callback(request)).resolves.toBe(result);
    expect(googleAuth.login).toHaveBeenCalledWith(user, {
      userAgent: 'unit-test',
      ipAddress: '127.0.0.1',
    });
  });

  it('validates a Google token and passes request metadata to loginWithIdToken', async () => {
    const request = { headers: { 'user-agent': 'unit-test' }, ip: '127.0.0.1' } as any;
    const result = { accessToken: 'access-token' };
    googleAuth.loginWithIdToken.mockResolvedValue(result);

    await expect(controller.loginWithToken({ idToken: 'google-token' } as any, request)).resolves.toBe(result);
    expect(googleAuth.loginWithIdToken).toHaveBeenCalledWith('google-token', {
      userAgent: 'unit-test',
      ipAddress: '127.0.0.1',
    });
  });
});
