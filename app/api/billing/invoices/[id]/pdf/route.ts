import { NextRequest, NextResponse } from 'next/server';
import { invoiceGenerator } from '@/lib/billing/invoice-generator';
import { getCurrentUser } from '@/lib/auth-utils';
import { db } from '@/db';
import { invoice } from '@/db/schema';
import { eq } from 'drizzle-orm';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get invoice to check permissions
    const [invoiceRecord] = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, id))
      .limit(1);

    if (!invoiceRecord) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Check permissions
    if (!user.isAdmin && user.customerId !== invoiceRecord.customerId) {
      return NextResponse.json(
        { error: 'Unauthorized - You can only access your own invoices' },
        { status: 403 }
      );
    }

    // Generate PDF
    const pdfBuffer = await invoiceGenerator.generatePDF(id);

    if (!pdfBuffer) {
      return NextResponse.json(
        { error: 'Failed to generate PDF' },
        { status: 500 }
      );
    }

    // Return PDF as download
    const invoiceNumber = invoiceRecord.invoiceNumber.replace(/\//g, '-');

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoiceNumber}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });

  } catch (error) {
    console.error('Error generating invoice PDF:', error);
    return NextResponse.json(
      { error: 'Failed to generate invoice PDF' },
      { status: 500 }
    );
  }
}