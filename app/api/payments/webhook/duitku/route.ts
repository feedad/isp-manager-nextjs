import { NextRequest, NextResponse } from 'next/server';
import { paymentProcessor } from '@/lib/payment/processor';
import { auditLog } from '@/db/schema';
import { db } from '@/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const signature = request.headers.get('x-signature');

    // Log incoming webhook
    console.log('Duitku webhook received:', {
      body,
      signature,
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
    });

    // Process the webhook
    const result = await paymentProcessor.processWebhook('duitku', body);

    // Log webhook processing
    await db.insert(auditLog).values({
      action: 'duitku_webhook_received',
      entity: 'payment_webhook',
      entityId: body.reference || body.merchantOrderId || 'unknown',
      oldValues: null,
      newValues: {
        body,
        signature,
        result,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
      createdAt: new Date(),
    });

    if (result.success) {
      return NextResponse.json({
        status: 'success',
        message: result.message,
      });
    } else {
      return NextResponse.json({
        status: 'error',
        message: result.message,
      }, { status: 400 });
    }

  } catch (error) {
    console.error('Error processing Duitku webhook:', error);

    // Log error
    await db.insert(auditLog).values({
      action: 'duitku_webhook_error',
      entity: 'payment_webhook',
      entityId: 'error',
      oldValues: null,
      newValues: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      },
      createdAt: new Date(),
    });

    return NextResponse.json({
      status: 'error',
      message: 'Webhook processing failed',
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'error',
    message: 'Only POST requests are allowed for webhooks',
  }, { status: 405 });
}