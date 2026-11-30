import { ConfigService } from '@nestjs/config';
import { DB_BACKUP_S3_CLIENT } from './backups.constants';
import { DbBackupService } from './db-backup.service';

describe('DbBackupService', () => {
  const values: Record<string, string | boolean> = { BACKUP_ENABLED: false };
  const config = { get: jest.fn((key: string, fallback?: unknown) => values[key] ?? fallback) };
  const s3Client = { send: jest.fn() };
  let service: DbBackupService;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(values, { BACKUP_ENABLED: false });
    service = new DbBackupService(
      config as unknown as ConfigService,
      s3Client as any,
    );
  });

  it('records a skipped run while backups are disabled', async () => {
    const status = await service.runBackup();
    expect(status).toMatchObject({ state: 'SKIPPED', message: 'Database backups are disabled' });
    expect(service.getLastRunStatus()).toEqual(status);
    expect(s3Client.send).not.toHaveBeenCalled();
  });

  it('records a failure when required database configuration is missing', async () => {
    Object.assign(values, { BACKUP_ENABLED: true });
    const status = await service.runBackup();
    expect(status.state).toBe('FAILED');
    expect(status.message).toContain('DATABASE_URL');
    expect(s3Client.send).not.toHaveBeenCalled();
  });

  it('returns a copy of the last run status', async () => {
    await service.runBackup();
    const first = service.getLastRunStatus();
    const second = service.getLastRunStatus();
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });
});
