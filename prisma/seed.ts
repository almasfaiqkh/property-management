import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Start seeding...')

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@property.com' },
    update: {},
    create: {
      name: 'Admin System',
      email: 'admin@property.com',
      password: adminPassword,
      role: 'ADMIN',
      phone: '+628123456789'
    },
  })

  // Create owner user
  const ownerPassword = await bcrypt.hash('owner123', 12)
  const owner = await prisma.user.upsert({
    where: { email: 'owner@property.com' },
    update: {},
    create: {
      name: 'Pemilik Properti',
      email: 'owner@property.com',
      password: ownerPassword,
      role: 'OWNER',
      phone: '+628987654321'
    },
  })

  console.log('Created users:', { admin, owner })

  // Create sample properties
  const kostProperty = await prisma.property.create({
    data: {
      ownerId: owner.id,
      type: 'KOST',
      name: 'Kost Syariah Mulia',
      address: 'Jl. Sudirman No. 123, Jakarta Pusat',
      description: 'Kost syariah dengan fasilitas lengkap dan nyaman',
      totalUnit: 10,
    },
  })

  const villaProperty = await prisma.property.create({
    data: {
      ownerId: owner.id,
      type: 'VILLA',
      name: 'Villa Bali Indah',
      address: 'Jl. Pantai Kuta No. 45, Bali',
      description: 'Villa mewah dengan pemandangan laut yang menakjubkan',
      totalUnit: 5,
    },
  })

  console.log('Created properties:', { kostProperty, villaProperty })

  // Create property units
  const units = []
  for (let i = 1; i <= 10; i++) {
    const unit = await prisma.propertyUnit.create({
      data: {
        propertyId: kostProperty.id,
        unitName: `Kamar ${i}`,
        status: i <= 7 ? 'OCCUPIED' : 'EMPTY',
        price: 1500000 + (i * 100000),
        notes: i <= 7 ? `Diisi oleh penghuni ${i}` : 'Kamar tersedia',
      },
    })
    units.push(unit)
  }

  for (let i = 1; i <= 5; i++) {
    const unit = await prisma.propertyUnit.create({
      data: {
        propertyId: villaProperty.id,
        unitName: `Villa ${i}`,
        status: i <= 3 ? 'OCCUPIED' : 'EMPTY',
        price: 5000000 + (i * 500000),
        notes: i <= 3 ? `Diisi oleh tamu ${i}` : 'Villa tersedia',
      },
    })
    units.push(unit)
  }

  console.log('Created units:', units.length)

  // Create sample tenants
  const tenants = []
  for (let i = 1; i <= 10; i++) {
    if (i <= units.length && units[i - 1].status === 'OCCUPIED') {
      const tenant = await prisma.tenant.create({
        data: {
          unitId: units[i - 1].id,
          name: `Penghuni ${i}`,
          phone: `+628${1000000000 + i}`,
          idCard: `123456789012345${i}`,
          startDate: new Date(2024, 0, 1),
          endDate: new Date(2024, 11, 31),
          status: 'ACTIVE',
        },
      })
      tenants.push(tenant)
    }
  }

  console.log('Created tenants:', tenants.length)

  // Create sample payments
  const payments = []
  for (let i = 1; i <= tenants.length; i++) {
    const payment = await prisma.payment.create({
      data: {
        tenantId: tenants[i - 1].id,
        unitId: tenants[i - 1].unitId,
        amount: units[i - 1].price,
        month: '2024-01',
        status: i <= 8 ? 'PAID' : 'PENDING',
        proofImage: i <= 8 ? `proof_${i}.jpg` : null,
      },
    })
    payments.push(payment)
  }

  console.log('Created payments:', payments.length)

  // Create sample maintenance
  const maintenance = await prisma.maintenance.create({
    data: {
      propertyId: kostProperty.id,
      unitId: units[0].id,
      description: 'Perbaikan keran air yang bocor',
      cost: 250000,
      status: 'PENDING',
      beforePhoto: 'before_repair.jpg',
    },
  })

  console.log('Created maintenance:', maintenance)

  // Create sample report
  const report = await prisma.report.create({
    data: {
      propertyId: kostProperty.id,
      month: '2024-01',
      occupancyRate: 70.0,
      revenue: 10500000,
      detailJson: JSON.stringify({
        totalUnits: 10,
        occupiedUnits: 7,
        totalRevenue: 10500000,
        expenses: 250000,
        netIncome: 10250000
      }),
    },
  })

  console.log('Created report:', report)

  console.log('Seeding finished.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })