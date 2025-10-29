import { NextRequest, NextResponse } from 'next/server';
import { billingEngine } from '@/lib/billing/engine';
import { getCurrentUser } from '@/lib/auth-utils';
import { auditLog } from '@/db/schema';
import { db } from '@/db';

export async function POST(request: NextRequest) {
  try {
    // Verify authentication and permissions
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    // Generate due invoices
    const results = await billingEngine.generateDueInvoices();

    // Log the operation
    await db.insert(auditLog).values({
      userId: user.id,
      action: 'bulk_invoice_generation',
      entity: 'invoice',
      entityId: 'bulk',
      oldValues: null,
      newValues: {
        generated: results.generated,
        errors: results.errors,
        timestamp: new Date(),
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: `Generated ${results.generated} invoices`,
      generated: results.generated,
      errors: results.errors,
    });

  } catch (error) {
    console.error('Error generating invoices:', error);
    return NextResponse.json(
      { error: 'Failed to generate invoices' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Just return info about the endpoint
    return NextResponse.json({
      message: 'POST to generate all due invoices',
      description: 'Generates invoices for all services that are due for billing',
    });

  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}