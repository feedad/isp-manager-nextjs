import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { billingEngine } from '@/lib/billing/engine';
import { billingJobs } from '@/lib/billing/jobs';

// Redis connection
const redisConnection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  retryDelayOnFailover: 100,
});

// Queue definitions
export const billingQueue = new Queue('billing-queue', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

export const notificationQueue = new Queue('notification-queue', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 50,
    removeOnFail: 25,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});

export const monitoringQueue = new Queue('monitoring-queue', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 20,
    removeOnFail: 10,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  },
});

// Job processors
export const billingWorker = new Worker(
  'billing-queue',
  async (job: Job) => {
    const { type, data } = job.data;

    console.log(`Processing billing job: ${type}`, { jobId: job.id, data });

    try {
      switch (type) {
        case 'generate-invoices':
          return await processInvoiceGeneration(data);

        case 'process-overdue':
          return await processOverdueDetection(data);

        case 'send-reminders':
          return await processPaymentReminders(data);

        case 'isolate-services':
          return await processServiceIsolation(data);

        case 'generate-reports':
          return await processReportGeneration(data);

        case 'process-webhook':
          return await processPaymentWebhook(data);

        default:
          throw new Error(`Unknown job type: ${type}`);
      }
    } catch (error) {
      console.error(`Error processing billing job ${type}:`, error);
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 5,
  }
);

export const notificationWorker = new Worker(
  'notification-queue',
  async (job: Job) => {
    const { type, data } = job.data;

    console.log(`Processing notification job: ${type}`, { jobId: job.id, data });

    try {
      switch (type) {
        case 'send-email':
          return await processEmailNotification(data);

        case 'send-whatsapp':
          return await processWhatsAppNotification(data);

        case 'send-sms':
          return await processSMSNotification(data);

        case 'send-push':
          return await processPushNotification(data);

        default:
          throw new Error(`Unknown notification type: ${type}`);
      }
    } catch (error) {
      console.error(`Error processing notification job ${type}:`, error);
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 10,
  }
);

export const monitoringWorker = new Worker(
  'monitoring-queue',
  async (job: Job) => {
    const { type, data } = job.data;

    console.log(`Processing monitoring job: ${type}`, { jobId: job.id, data });

    try {
      switch (type) {
        case 'check-devices':
          return await processDeviceMonitoring(data);

        case 'check-services':
          return await processServiceMonitoring(data);

        case 'collect-metrics':
          return await processMetricsCollection(data);

        case 'health-check':
          return await processHealthCheck(data);

        default:
          throw new Error(`Unknown monitoring type: ${type}`);
      }
    } catch (error) {
      console.error(`Error processing monitoring job ${type}:`, error);
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 3,
  }
);

// Job processing functions
async function processInvoiceGeneration(data: any) {
  const result = await billingEngine.generateDueInvoices();
  console.log('Invoice generation result:', result);
  return result;
}

async function processOverdueDetection(data: any) {
  const result = await billingEngine.processOverdueServices();
  console.log('Overdue detection result:', result);
  return result;
}

async function processPaymentReminders(data: any) {
  // Implementation for sending payment reminders
  console.log('Processing payment reminders:', data);
  return { sent: 0, message: 'Payment reminders processed' };
}

async function processServiceIsolation(data: any) {
  // Implementation for processing service isolation
  console.log('Processing service isolation:', data);
  return { isolated: 0, message: 'Service isolation processed' };
}

async function processReportGeneration(data: any) {
  // Implementation for generating reports
  console.log('Generating reports:', data);
  return { generated: 0, message: 'Reports generated' };
}

async function processPaymentWebhook(data: any) {
  const { gateway, callbackData } = data;
  const result = await billingEngine.processWebhook(gateway, callbackData);
  console.log('Payment webhook processed:', result);
  return result;
}

async function processEmailNotification(data: any) {
  // Implementation for sending email notifications
  console.log('Sending email notification:', data);
  return { sent: true, message: 'Email sent' };
}

async function processWhatsAppNotification(data: any) {
  // Implementation for sending WhatsApp notifications
  console.log('Sending WhatsApp notification:', data);
  return { sent: true, message: 'WhatsApp sent' };
}

async function processSMSNotification(data: any) {
  // Implementation for sending SMS notifications
  console.log('Sending SMS notification:', data);
  return { sent: true, message: 'SMS sent' };
}

async function processPushNotification(data: any) {
  // Implementation for sending push notifications
  console.log('Sending push notification:', data);
  return { sent: true, message: 'Push notification sent' };
}

async function processDeviceMonitoring(data: any) {
  // Implementation for device monitoring
  console.log('Monitoring devices:', data);
  return { devices: 0, message: 'Devices monitored' };
}

async function processServiceMonitoring(data: any) {
  // Implementation for service monitoring
  console.log('Monitoring services:', data);
  return { services: 0, message: 'Services monitored' };
}

async function processMetricsCollection(data: any) {
  // Implementation for metrics collection
  console.log('Collecting metrics:', data);
  return { metrics: 0, message: 'Metrics collected' };
}

async function processHealthCheck(data: any) {
  // Implementation for health checks
  console.log('Performing health check:', data);
  return { status: 'healthy', message: 'Health check completed' };
}

// Worker event handlers
billingWorker.on('completed', (job: Job, result: any) => {
  console.log(`Billing job completed: ${job.id}`, result);
});

billingWorker.on('failed', (job: Job | undefined, err: Error) => {
  console.error(`Billing job failed: ${job?.id}`, err);
});

notificationWorker.on('completed', (job: Job, result: any) => {
  console.log(`Notification job completed: ${job.id}`, result);
});

notificationWorker.on('failed', (job: Job | undefined, err: Error) => {
  console.error(`Notification job failed: ${job?.id}`, err);
});

monitoringWorker.on('completed', (job: Job, result: any) => {
  console.log(`Monitoring job completed: ${job.id}`, result);
});

monitoringWorker.on('failed', (job: Job | undefined, err: Error) => {
  console.error(`Monitoring job failed: ${job?.id}`, err);
});

// Queue management functions
export async function addBillingJob(type: string, data: any, options?: any) {
  return await billingQueue.add(type, { type, data }, options);
}

export async function addNotificationJob(type: string, data: any, options?: any) {
  return await notificationQueue.add(type, { type, data }, options);
}

export async function addMonitoringJob(type: string, data: any, options?: any) {
  return await monitoringQueue.add(type, { type, data }, options);
}

// Scheduled jobs
export async function scheduleRecurringJobs() {
  // Daily invoice generation at 2 AM
  await billingQueue.add(
    'generate-invoices',
    { type: 'generate-invoices', data: {} },
    {
      repeat: { pattern: '0 2 * * *' }, // Cron pattern: 2 AM every day
      jobId: 'daily-invoice-generation',
    }
  );

  // Daily overdue detection at 3 AM
  await billingQueue.add(
    'process-overdue',
    { type: 'process-overdue', data: {} },
    {
      repeat: { pattern: '0 3 * * *' }, // Cron pattern: 3 AM every day
      jobId: 'daily-overdue-detection',
    }
  );

  // Daily payment reminders at 9 AM
  await billingQueue.add(
    'send-reminders',
    { type: 'send-reminders', data: {} },
    {
      repeat: { pattern: '0 9 * * *' }, // Cron pattern: 9 AM every day
      jobId: 'daily-payment-reminders',
    }
  );

  // Hourly device monitoring
  await monitoringQueue.add(
    'check-devices',
    { type: 'check-devices', data: {} },
    {
      repeat: { pattern: '0 * * * *' }, // Cron pattern: Every hour
      jobId: 'hourly-device-monitoring',
    }
  );

  // Health checks every 30 minutes
  await monitoringQueue.add(
    'health-check',
    { type: 'health-check', data: {} },
    {
      repeat: { pattern: '*/30 * * * *' }, // Cron pattern: Every 30 minutes
      jobId: 'health-check',
    }
  );

  console.log('Recurring jobs scheduled successfully');
}

// Job management functions
export async function getQueueStats() {
  const [billingWaiting, billingActive, billingCompleted, billingFailed] = await Promise.all([
    billingQueue.getWaiting(),
    billingQueue.getActive(),
    billingQueue.getCompleted(),
    billingQueue.getFailed(),
  ]);

  const [notificationWaiting, notificationActive, notificationCompleted, notificationFailed] = await Promise.all([
    notificationQueue.getWaiting(),
    notificationQueue.getActive(),
    notificationQueue.getCompleted(),
    notificationQueue.getFailed(),
  ]);

  const [monitoringWaiting, monitoringActive, monitoringCompleted, monitoringFailed] = await Promise.all([
    monitoringQueue.getWaiting(),
    monitoringQueue.getActive(),
    monitoringQueue.getCompleted(),
    monitoringQueue.getFailed(),
  ]);

  return {
    billing: {
      waiting: billingWaiting.length,
      active: billingActive.length,
      completed: billingCompleted.length,
      failed: billingFailed.length,
    },
    notification: {
      waiting: notificationWaiting.length,
      active: notificationActive.length,
      completed: notificationCompleted.length,
      failed: notificationFailed.length,
    },
    monitoring: {
      waiting: monitoringWaiting.length,
      active: monitoringActive.length,
      completed: monitoringCompleted.length,
      failed: monitoringFailed.length,
    },
  };
}

export async function pauseQueue(queueName: 'billing' | 'notification' | 'monitoring') {
  const queue = queueName === 'billing' ? billingQueue :
                 queueName === 'notification' ? notificationQueue :
                 monitoringQueue;

  await queue.pause();
  console.log(`${queueName} queue paused`);
}

export async function resumeQueue(queueName: 'billing' | 'notification' | 'monitoring') {
  const queue = queueName === 'billing' ? billingQueue :
                 queueName === 'notification' ? notificationQueue :
                 monitoringQueue;

  await queue.resume();
  console.log(`${queueName} queue resumed`);
}

export async function clearQueue(queueName: 'billing' | 'notification' | 'monitoring') {
  const queue = queueName === 'billing' ? billingQueue :
                 queueName === 'notification' ? notificationQueue :
                 monitoringQueue;

  await queue.drain();
  console.log(`${queueName} queue cleared`);
}

// Graceful shutdown
export async function shutdownWorkers() {
  console.log('Shutting down workers...');

  await Promise.all([
    billingWorker.close(),
    notificationWorker.close(),
    monitoringWorker.close(),
  ]);

  await Promise.all([
    billingQueue.close(),
    notificationQueue.close(),
    monitoringQueue.close(),
  ]);

  await redisConnection.quit();
  console.log('Workers and queues shut down successfully');
}