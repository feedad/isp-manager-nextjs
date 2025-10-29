import 'dotenv/config';
import { db } from './index';
import { eq } from 'drizzle-orm';
import {
  user,
  customer,
  servicePackage,
  customerService,
  billingProfile,
  ispConfiguration,
  networkDevice,
  hotspotVoucher
} from './schema';
import { generateCustomerId, generateServiceId, generateVoucherCode } from '../lib/billing/helpers';
import { hash } from 'bcryptjs';

async function hashPassword(password: string): Promise<string> {
  return await hash(password, 12);
}

export async function seedDatabase() {
  console.log('🌱 Starting database seeding...');

  try {
    // 1. Create ISP Configuration
    console.log('📋 Creating ISP configuration...');
    const [ispConfig] = await db.insert(ispConfiguration).values({
      name: 'demo-isp',
      displayName: 'Demo ISP Management',
      domain: 'demo-isp.com',
      contactEmail: 'admin@demo-isp.com',
      contactPhone: '+62 812-3456-7890',
      address: 'Jl. Demo No. 123, Jakarta, Indonesia',
      taxEnabled: true,
      taxRate: 11,
      currency: 'IDR',
      timezone: 'Asia/Jakarta',
      dateFormat: 'DD/MM/YYYY',
      settings: {
        theme: 'default',
        logoUrl: '/logo.png',
        autoIsolation: true,
        paymentGateways: ['tripay', 'duitku'],
        notificationChannels: ['email', 'whatsapp']
      },
      isActive: true
    }).returning();

    const ispId = ispConfig.id;

    // 2. Create Users
    console.log('👤 Creating users...');
    const adminPassword = await hashPassword('admin123');
    const techPassword = await hashPassword('tech123');
    const customerPassword = await hashPassword('customer123');

    const [adminUser] = await db.insert(user).values([
      {
        name: 'Administrator',
        email: 'admin@demo-isp.com',
        role: 'admin',
        phone: '+62 812-3456-7890',
        address: 'Jl. Demo No. 123, Jakarta, Indonesia',
        isActive: true,
        password: adminPassword,
        ispId
      }
    ]).returning();

    const [techUser] = await db.insert(user).values([
      {
        name: 'John Technician',
        email: 'tech@demo-isp.com',
        role: 'technician',
        phone: '+62 812-3456-7891',
        address: 'Jl. Demo No. 456, Jakarta, Indonesia',
        isActive: true,
        password: techPassword,
        ispId
      }
    ]).returning();

    const [customerUser] = await db.insert(user).values([
      {
        name: 'Ahmad Wijaya',
        email: 'ahmad.wijaya@email.com',
        role: 'customer',
        phone: '+62 812-3456-7892',
        address: 'Jl. Customer No. 789, Jakarta, Indonesia',
        isActive: true,
        password: customerPassword,
        ispId
      }
    ]).returning();

    // 3. Create Customers
    console.log('👥 Creating customers...');
    const [demoCustomer] = await db.insert(customer).values([
      {
        userId: customerUser.id,
        customerId: generateCustomerId('ISP', 1),
        nik: '3171051234560001',
        gender: 'male',
        birthDate: new Date('1990-01-15'),
        company: 'PT. Demo Company',
        taxId: '12.345.678.9-123.000',
        status: 'active',
        registrationDate: new Date(),
        notes: 'Demo customer for testing',
        ispId
      }
    ]).returning();

    // 4. Create Service Packages
    console.log('📦 Creating service packages...');
    const packages = await db.insert(servicePackage).values([
      {
        name: 'Paket Basic',
        description: 'Paket internet dasar untuk rumahan',
        type: 'internet',
        speed: '10 Mbps',
        quota: 'Unlimited',
        periodDays: 30,
        price: 150000,
        taxRate: 11,
        isActive: true,
        setupFee: 50000,
        ispId
      },
      {
        name: 'Paket Standard',
        description: 'Paket internet standar dengan kecepatan lebih tinggi',
        type: 'internet',
        speed: '25 Mbps',
        quota: 'Unlimited',
        periodDays: 30,
        price: 250000,
        taxRate: 11,
        isActive: true,
        setupFee: 75000,
        ispId
      },
      {
        name: 'Paket Premium',
        description: 'Paket internet premium untuk kebutuhan tinggi',
        type: 'internet',
        speed: '50 Mbps',
        quota: 'Unlimited',
        periodDays: 30,
        price: 450000,
        taxRate: 11,
        isActive: true,
        setupFee: 100000,
        ispId
      },
      {
        name: 'Paket Gaming',
        description: 'Paket khusus gaming dengan latency rendah',
        type: 'internet',
        speed: '100 Mbps',
        quota: 'Unlimited',
        periodDays: 30,
        price: 750000,
        taxRate: 11,
        isActive: true,
        setupFee: 150000,
        ispId
      },
      {
        name: 'Paket Isolir',
        description: 'Paket isolir untuk pelanggan yang menunggak',
        type: 'internet',
        speed: '1 Mbps',
        quota: '500MB',
        periodDays: 30,
        price: 0,
        taxRate: 0,
        isActive: true,
        setupFee: 0,
        ispId
      }
    ]).returning();

    // Set isolation package ID for other packages
    const isolationPackage = packages.find(pkg => pkg.name === 'Paket Isolir');
    if (isolationPackage) {
      await db.update(servicePackage)
        .set({ isolationPackageId: isolationPackage.id })
        .where(eq(servicePackage.id, packages[0].id));

      await db.update(servicePackage)
        .set({ isolationPackageId: isolationPackage.id })
        .where(eq(servicePackage.id, packages[1].id));

      await db.update(servicePackage)
        .set({ isolationPackageId: isolationPackage.id })
        .where(eq(servicePackage.id, packages[2].id));

      await db.update(servicePackage)
        .set({ isolationPackageId: isolationPackage.id })
        .where(eq(servicePackage.id, packages[3].id));
    }

    // 5. Create Customer Service
    console.log('🔌 Creating customer services...');
    const [customerServiceData] = await db.insert(customerService).values([
      {
        customerId: demoCustomer.id,
        packageId: packages[1].id, // Standard package
        serviceId: generateServiceId(demoCustomer.customerId, 1),
        username: 'ahmadwijaya',
        password: 'password123',
        ipAddress: '192.168.1.100',
        macAddress: 'AA:BB:CC:DD:EE:FF',
        activationDate: new Date(),
        status: 'active',
        billingCycle: 'monthly',
        reconnectionMethod: 'from_isolation_date',
        isolationUserGroup: 'isolated',
        nasId: 'mikrotik-01',
        mikrotikProfile: 'standard-profile',
        ispId
      }
    ]).returning();

    // 6. Create Billing Profile
    console.log('💳 Creating billing profiles...');
    const [billingProfileData] = await db.insert(billingProfile).values([
      {
        customerId: demoCustomer.id,
        name: 'Default Billing Profile',
        cycleType: 'monthly',
        dueDays: 5,
        enableTax: true,
        taxRate: 11,
        autoBilling: true,
        isActive: true,
        ispId
      }
    ]).returning();

    // 7. Create Network Devices
    console.log('🌐 Creating network devices...');
    await db.insert(networkDevice).values([
      {
        name: 'Mikrotik Core Router',
        type: 'mikrotik',
        brand: 'Mikrotik',
        model: 'CCR1036-12G-4S',
        ipAddress: '192.168.0.1',
        username: 'admin',
        password: 'mikrotik123',
        snmpCommunity: 'public',
        location: 'Data Center',
        coordinates: '-6.2088,106.8456',
        status: 'online',
        lastSeen: new Date(),
        configuration: {
          apiPort: 8728,
          apiEnabled: true,
          snmpEnabled: true
        },
        ispId
      },
      {
        name: 'OLT Main',
        type: 'olt',
        brand: 'Huawei',
        model: 'MA5800-X15',
        ipAddress: '192.168.0.10',
        username: 'admin',
        password: 'huawei123',
        snmpCommunity: 'public',
        location: 'Central Office',
        coordinates: '-6.2088,106.8456',
        status: 'online',
        lastSeen: new Date(),
        configuration: {
          snmpPort: 161,
          telnetPort: 23
        },
        ispId
      },
      {
        name: 'Access Point 01',
        type: 'access_point',
        brand: 'Ubiquiti',
        model: 'UniFi AP AC Pro',
        ipAddress: '192.168.1.10',
        username: 'ubnt',
        password: 'ubnt123',
        snmpCommunity: 'public',
        location: 'Building A',
        coordinates: '-6.2088,106.8456',
        status: 'online',
        lastSeen: new Date(),
        configuration: {
          wifiChannel: 6,
          wifiBandwidth: 40
        },
        ispId
      }
    ]);

    // 8. Create Hotspot Vouchers
    console.log('🎫 Creating hotspot vouchers...');
    const voucherPackage = packages.find(pkg => pkg.name === 'Paket Basic');
    if (voucherPackage) {
      const vouchers = [];
      for (let i = 0; i < 10; i++) {
        vouchers.push({
          voucherCode: generateVoucherCode(),
          packageId: voucherPackage.id,
          profile: 'hotspot-basic',
          username: `hs${generateVoucherCode(6).toLowerCase()}`,
          password: generateVoucherCode(8),
          price: 10000,
          timeLimit: '2h',
          dataLimit: '1GB',
          status: 'available',
          generatedBy: adminUser.id,
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
          ispId
        });
      }

      await db.insert(hotspotVoucher).values(vouchers);
    }

    console.log('✅ Database seeding completed successfully!');
    console.log('\n📊 Created entities:');
    console.log(`  - ISP Configuration: ${ispConfig.displayName}`);
    console.log(`  - Users: 3 (admin, technician, customer)`);
    console.log(`  - Customers: 1`);
    console.log(`  - Service Packages: 5`);
    console.log(`  - Customer Services: 1`);
    console.log(`  - Billing Profiles: 1`);
    console.log(`  - Network Devices: 3`);
    console.log(`  - Hotspot Vouchers: 10`);

    console.log('\n🔑 Login credentials:');
    console.log(`  Admin: admin@demo-isp.com / admin123`);
    console.log(`  Technician: tech@demo-isp.com / tech123`);
    console.log(`  Customer: ahmad.wijaya@email.com / customer123`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

export async function resetDatabase() {
  console.log('🔄 Resetting database...');

  try {
    // Delete in order to respect foreign key constraints
    await db.delete(hotspotVoucher);
    await db.delete(ticketResponse);
    await db.delete(supportTicket);
    await db.delete(networkDevice);
    await db.delete(billingProfile);
    await db.delete(customerService);
    await db.delete(servicePackage);
    await db.delete(customer);
    await db.delete(user);
    await db.delete(ispConfiguration);

    console.log('✅ Database reset completed!');
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}