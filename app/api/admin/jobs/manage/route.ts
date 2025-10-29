import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-utils';
import { addBillingJob, addNotificationJob, addMonitoringJob } from '@/lib/queue/worker';
import { z } from 'zod';

const jobRequestSchema = z.object({
  queue: z.enum(['billing', 'notification', 'monitoring']),
  type: z.string(),
  data: z.record(z.any()),
  options: z.record(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = jobRequestSchema.parse(body);

    let job;
    switch (validatedData.queue) {
      case 'billing':
        job = await addBillingJob(validatedData.type, validatedData.data, validatedData.options);
        break;
      case 'notification':
        job = await addNotificationJob(validatedData.type, validatedData.data, validatedData.options);
        break;
      case 'monitoring':
        job = await addMonitoringJob(validatedData.type, validatedData.data, validatedData.options);
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid queue specified' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      message: 'Job added successfully',
      job: {
        id: job.id,
        name: job.name,
        data: job.data,
        opts: job.opts,
      },
    });

  } catch (error) {
    console.error('Error adding job:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to add job' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const queue = searchParams.get('queue') as 'billing' | 'notification' | 'monitoring';
    const action = searchParams.get('action'); // pause, resume, clear

    if (!queue || !action) {
      return NextResponse.json(
        { error: 'Queue and action parameters are required' },
        { status: 400 }
      );
    }

    if (!['pause', 'resume', 'clear'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be pause, resume, or clear' },
        { status: 400 }
      );
    }

    const { pauseQueue, resumeQueue, clearQueue } = await import('@/lib/queue/worker');

    switch (action) {
      case 'pause':
        await pauseQueue(queue);
        break;
      case 'resume':
        await resumeQueue(queue);
        break;
      case 'clear':
        await clearQueue(queue);
        break;
    }

    return NextResponse.json({
      success: true,
      message: `${action} action performed on ${queue} queue successfully`,
    });

  } catch (error) {
    console.error('Error managing queue:', error);
    return NextResponse.json(
      { error: 'Failed to manage queue' },
      { status: 500 }
    );
  }
}