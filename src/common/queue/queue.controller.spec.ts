import { QueueController } from './queue.controller';
import { QueueService } from './queue.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { GUARDS_METADATA } from '@nestjs/common/constants';

describe('QueueController', () => {
  const queueService = {
    getJobStatus: jest.fn(),
    getQueueMetrics: jest.fn(),
    listDeadLetterJobs: jest.fn(),
    requeueDeadLetterJob: jest.fn(),
  };
  let controller: QueueController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new QueueController(queueService as unknown as QueueService);
  });

  it('looks up a job for the authenticated user', async () => {
    const result = { id: 'job-1', state: 'completed' };
    queueService.getJobStatus.mockResolvedValue(result);

    await expect(controller.getJobStatus('job-1', 'user-1')).resolves.toBe(result);
    expect(queueService.getJobStatus).toHaveBeenCalledWith('job-1', 'user-1');
  });

  it('returns queue metrics without a user argument', () => {
    const result = { queues: 2 };
    queueService.getQueueMetrics.mockReturnValue(result);

    expect(controller.getQueueMetrics()).toBe(result);
    expect(queueService.getQueueMetrics).toHaveBeenCalledWith();
  });

  it('lists dead-letter jobs without a user argument', () => {
    const result = [{ id: 'job-2' }];
    queueService.listDeadLetterJobs.mockReturnValue(result);

    expect(controller.getDeadLetterJobs()).toBe(result);
    expect(queueService.listDeadLetterJobs).toHaveBeenCalledWith();
  });

  it('requeues a dead-letter job by its ID', async () => {
    queueService.requeueDeadLetterJob.mockResolvedValue({ id: 'job-2' });

    await expect(controller.requeueDeadLetterJob('job-2')).resolves.toEqual({ id: 'job-2' });
    expect(queueService.requeueDeadLetterJob).toHaveBeenCalledWith('job-2');
  });

  it('protects queue routes with the JWT guard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, QueueController)).toContain(JwtAuthGuard);
  });
});
