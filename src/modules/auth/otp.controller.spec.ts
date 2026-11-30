import { GUARDS_METADATA } from '@nestjs/common/constants';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

describe('OtpController', () => {
  const otpService = {
    sendOtp: jest.fn(),
    verifyOtp: jest.fn(),
    getVerificationStatus: jest.fn(),
  };
  let controller: OtpController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new OtpController(otpService as unknown as OtpService);
  });

  it('sends an OTP for the authenticated user', async () => {
    const dto = { phoneNumber: '+2348012345678', countryCode: 'NG' };
    otpService.sendOtp.mockResolvedValue(undefined);

    await expect(controller.sendOtp('user-1', dto)).resolves.toEqual({
      message: 'OTP sent successfully. Please check your phone.',
    });
    expect(otpService.sendOtp).toHaveBeenCalledWith('user-1', dto.phoneNumber, dto.countryCode);
  });

  it('verifies an OTP for the authenticated user', async () => {
    const dto = { phoneNumber: '+2348012345678', otp: '123456' };
    otpService.verifyOtp.mockResolvedValue(true);

    await expect(controller.verifyOtp('user-1', dto)).resolves.toEqual({
      message: 'Phone number verified successfully',
      verified: true,
    });
    expect(otpService.verifyOtp).toHaveBeenCalledWith('user-1', dto.phoneNumber, dto.otp);
  });

  it('returns verification status and requires JWT authentication', async () => {
    otpService.getVerificationStatus.mockResolvedValue({ verified: true });

    await expect(controller.getStatus('user-1')).resolves.toEqual({ verified: true });
    expect(otpService.getVerificationStatus).toHaveBeenCalledWith('user-1');
    expect(Reflect.getMetadata(GUARDS_METADATA, OtpController)).toContain(JwtAuthGuard);
  });
});
