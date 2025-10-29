import { db } from '@/db';
import { backgroundJob, auditLog } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { billingEngine } from './engine';
import { invoiceGenerator } from './invoice-generator';

export interface JobData {
  type: string;
  payload: any;
  scheduledAt?: Date;
  attempts?: number;
  maxAttempts?: number;
}

export class BillingJobs {
  /**
   * Schedule daily invoice generation job
   */
  async scheduleDailyInvoiceGeneration(): Promise<void> {
    await this.scheduleJob({
      type: 'daily_invoice_generation',
      payload: {},
      scheduledAt: this.getNextRunTime('0 2 * * *'), // 2 AM daily
    });
  }

  /**
   * Schedule overdue detection job
   */
  async scheduleOverdueDetection(): Promise<void> {
    await this.scheduleJob({
      type: 'overdue_detection',
      payload: {},
      scheduledAt: this.getNextRunTime('0 3 * * *'), // 3 AM daily
    });
  }

  /**
   * Schedule payment reminder job
   */
  async schedulePaymentReminders(): Promise<void> {
    await this.scheduleJob({
      type: 'payment_reminders',
      payload: {},
      scheduledAt: this.getNextRunTime('0 9 * * *'), // 9 AM daily
    });
  }

  /**
   * Schedule service isolation job
   */
  async scheduleServiceIsolation(): Promise<void> {
    await this.scheduleJob({
      type: 'service_isolation',
      payload: {},
      scheduledAt: this.getNextRunTime('0 1 * * *'), // 1 AM daily
    });
  }

  /**
   * Schedule monthly report generation
   */
  async scheduleMonthlyReports(): Promise<void> {
    await this.scheduleJob({
      type: 'monthly_reports',
      payload: {},
      scheduledAt: this.getNextRunTime('0 6 1 * *'), // 6 AM on 1st of each month
    });
  }

  /**
   * Schedule invoice PDF generation for new invoices
   */
  async scheduleInvoicePDFGeneration(invoiceId: string): Promise<void> {
    await this.scheduleJob({
      type: 'invoice_pdf_generation',
      payload: { invoiceId },
      scheduledAt: new Date(), // Run immediately
    });
  }

  /**
   * Schedule customer notifications
   */
  async scheduleCustomerNotification(
    type: 'payment_confirmation' | 'service_isolation' | 'service_reactivation' | 'invoice_due',
    customerId: string,
    data: any
  ): Promise<void> {
    await this.scheduleJob({
      type: 'customer_notification',
      payload: {
        notificationType: type,
        customerId,
        data,
      },
      scheduledAt: new Date(),
    });
  }

  /**
   * Process pending jobs
   */
  async processPendingJobs(): Promise<{ processed: number; failed: number }> {
    const results = { processed: 0, failed: 0 };

    try {
      // Get pending jobs that are ready to run
      const pendingJobs = await db
        .select()
        .from(backgroundJob)
        .where(
          eq(backgroundJob.status, 'waiting')
        );

      const now = new Date();

      for (const job of pendingJobs) {
        if (job.nextRunAt && new Date(job.nextRunAt) <= now) {
          try {
            await this.processJob(job);
            results.processed++;
          } catch (error) {
            console.error(`Failed to process job ${job.id}:`, error);
            results.failed++;
            await this.handleJobFailure(job, error);
          }
        }
      }

    } catch (error) {
      console.error('Error processing pending jobs:', error);
    }

    return results;
  }

  /**
   * Process individual job
   */
  private async processJob(job: any): Promise<void> {
    // Update job status to active
    await db
      .update(backgroundJob)
      .set({
        status: 'active',
        startedAt: new Date(),
        attempts: (job.attempts || 0) + 1,
      })
      .where(eq(backgroundJob.id, job.id));

    let result = null;
    let error = null;

    try {
      // Process job based on type
      switch (job.name) {
        case 'daily_invoice_generation':
          result = await billingEngine.generateDueInvoices();
          break;

        case 'overdue_detection':
          result = await billingEngine.processOverdueServices();
          break;

        case 'payment_reminders':
          result = await this.sendPaymentReminders();
          break;

        case 'service_isolation':
          result = await this.processServiceIsolation();
          break;

        case 'monthly_reports':
          result = await this.generateMonthlyReports();
          break;

        case 'invoice_pdf_generation':
          result = await this.generateInvoicePDF(job.data.invoiceId);
          break;

        case 'customer_notification':
          result = await this.sendCustomerNotification(job.data);
          break;

        default:
          throw new Error(`Unknown job type: ${job.name}`);
      }

      // Update job as completed
      await db
        .update(backgroundJob)
        .set({
          status: 'completed',
          completedAt: new Date(),
          result,
        })
        .where(eq(backgroundJob.id, job.id));

      // Log successful job completion
      await db.insert(auditLog).values({
        action: 'job_completed',
        entity: 'background_job',
        entityId: job.id,
        oldValues: null,
        newValues: {
          jobName: job.name,
          result,
          completedAt: new Date(),
        },
        createdAt: new Date(),
      });

    } catch (err) {
      error = err instanceof Error ? err.message : 'Unknown error';
      throw error;
    }
  }

  /**
   * Handle job failure
   */
  private async handleJobFailure(job: any, error: any): Promise<void> {
    const maxAttempts = job.maxAttempts || 3;
    const currentAttempts = job.attempts || 0;

    if (currentAttempts >= maxAttempts) {
      // Mark job as failed
      await db
        .update(backgroundJob)
        .set({
          status: 'failed',
          failedAt: new Date(),
          error: error.message || 'Unknown error',
        })
        .where(eq(backgroundJob.id, job.id));

      // Log job failure
      await db.insert(auditLog).values({
        action: 'job_failed',
        entity: 'background_job',
        entityId: job.id,
        oldValues: null,
        newValues: {
          jobName: job.name,
          error: error.message || 'Unknown error',
          failedAt: new Date(),
        },
        createdAt: new Date(),
      });

    } else {
      // Schedule retry with exponential backoff
      const retryDelay = Math.pow(2, currentAttempts) * 60000; // 2^attempt * 1 minute
      const nextRunAt = new Date(Date.now() + retryDelay);

      await db
        .update(backgroundJob)
        .set({
          status: 'waiting',
          nextRunAt,
          error: error.message || 'Unknown error',
        })
        .where(eq(backgroundJob.id, job.id));
    }
  }

  /**
   * Schedule a new job
   */
  private async scheduleJob(jobData: JobData): Promise<void> {
    await db.insert(backgroundJob).values({
      id: crypto.randomUUID(),
      name: jobData.type,
      data: jobData.payload,
      status: 'waiting',
      nextRunAt: jobData.scheduledAt || new Date(),
      attempts: 0,
      maxAttempts: jobData.maxAttempts || 3,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Get next run time from cron expression
   */
  private getNextRunTime(cronExpression: string): Date {
    // Simplified implementation - in production, use a proper cron parser
    // For now, return tomorrow at the specified time
    const [minute, hour] = cronExpression.split(' ').map(Number);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(hour, minute, 0, 0);
    return tomorrow;
  }

  // Job-specific implementations

  private async sendPaymentReminders(): Promise<{ sent: number }> {
    // Implementation for sending payment reminders
    // This would query for invoices due soon and send notifications
    return { sent: 0 };
  }

  private async processServiceIsolation(): Promise<{ isolated: number }> {
    // Implementation for processing service isolation
    // This would check for services that need to be isolated
    return { isolated: 0 };
  }

  private async generateMonthlyReports(): Promise<{ generated: number }> {
    // Implementation for generating monthly reports
    // This would generate financial and operational reports
    return { generated: 0 };
  }

  private async generateInvoicePDF(invoiceId: string): Promise<{ success: boolean }> {
    try {
      const pdfBuffer = await invoiceGenerator.generatePDF(invoiceId);
      return { success: !!pdfBuffer };
    } catch (error) {
      console.error('Error generating invoice PDF:', error);
      return { success: false };
    }
  }

  private async sendCustomerNotification(data: any): Promise<{ sent: boolean }> {
    try {
      // Implementation for sending customer notifications
      // This would send email/SMS/WhatsApp notifications
      console.log(`Sending ${data.notificationType} notification to customer ${data.customerId}`);
      return { sent: true };
    } catch (error) {
      console.error('Error sending customer notification:', error);
      return { sent: false };
    }
  }

  /**
   * Get job statistics
   */
  async getJobStats(): Promise<{
    total: number;
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  }> {
    const jobs = await db.select().from(backgroundJob);

    return {
      total: jobs.length,
      waiting: jobs.filter(job => job.status === 'waiting').length,
      active: jobs.filter(job => job.status === 'active').length,
      completed: jobs.filter(job => job.status === 'completed').length,
      failed: jobs.filter(job => job.status === 'failed').length,
    };
  }

  /**
   * Cleanup old completed jobs
   */
  async cleanupOldJobs(daysToKeep: number = 30): Promise<{ deleted: number }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    // In a real implementation, you would delete old jobs
    // For now, just return the count
    return { deleted: 0 };
  }

  /**
   * Retry failed jobs
   */
  async retryFailedJobs(): Promise<{ retried: number }> {
    const failedJobs = await db
      .select()
      .from(backgroundJob)
      .where(eq(backgroundJob.status, 'failed'));

    let retried = 0;

    for (const job of failedJobs) {
      await db
        .update(backgroundJob)
        .set({
          status: 'waiting',
          nextRunAt: new Date(),
          attempts: 0,
          error: null,
        })
        .where(eq(backgroundJob.id, job.id));

      retried++;
    }

    return { retried };
  }
}

export const billingJobs = new BillingJobs();