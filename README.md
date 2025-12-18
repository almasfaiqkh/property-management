# Sistem Manajemen Properti

Sistem manajemen properti yang komprehensif untuk mengelola kost, villa, guest house, dan kontrakan dengan dua role: Admin dan Pemilik Properti.

## Fitur

### 🏠 Manajemen Properti & Unit
- CRUD properti (kost, villa, guest house, kontrakan)
- Manajemen unit per properti
- Status properti (kosong, diisi, maintenance, dipesan)

### 👥 Manajemen Penghuni/Tamu
- Data penghuni lengkap dengan informasi kontak
- Manajemen periode sewa
- Status penghuni (aktif, checkout)
- Auto-update status unit saat penghuni checkout

### 💰 Manajemen Pembayaran
- Pencatatan pembayaran bulanan
- Upload bukti pembayaran
- Status pembayaran (lunas, menunggu, terlambat)
- Tracking per penghuni dan per bulan

### 📊 Laporan & Grafik
- Dashboard dengan statistik real-time
- Grafik pendapatan bulanan
- Tingkat hunian
- Distribusi properti
- Status pembayaran
- Filter berdasarkan tahun dan properti

### 🎫 Sistem Ticketing/Chat
- Sistem komunikasi antara admin dan owner
- Status tracking (buka, dalam proses, selesai, ditutup)
- Manajemen permintaan bantuan

### 🔧 Maintenance Management
- Permintaan maintenance per properti/unit
- Upload foto sebelum dan sesudah
- Tracking biaya maintenance
- Status progress (menunggu, dalam proses, selesai)

### 🔐 Role-Based Access Control
- **Admin**: Akses penuh ke semua fitur
- **Owner**: Akses hanya ke properti miliknya

## Teknologi

- **Frontend**: Next.js 15, React 19, TypeScript
- **Backend**: Next.js API Routes
- **Database**: SQLite dengan Prisma ORM
- **UI**: Tailwind CSS + shadcn/ui
- **Authentication**: NextAuth.js
- **Charts**: Recharts
- **Icons**: Lucide React

## Struktur Database

### Users
- id, role (admin/owner), name, email, phone, password, created_at

### Properties
- id, owner_id, type (kost/villa/guesthouse/kontrakan), name, address, description, total_unit, created_at

### Property Units
- id, property_id, unit_name, status (empty/occupied/maintenance/booked), price, notes

### Tenants
- id, unit_id, name, phone, id_card, start_date, end_date, status (active/checkout)

### Payments
- id, tenant_id, unit_id, amount, month, status (paid/pending/late), proof_image

### Maintenance
- id, property_id, unit_id, description, cost, status (pending/in_progress/completed), before_photo, after_photo

### Reports
- id, property_id, month, occupancy_rate, revenue, detail_json

### Tickets
- id, user_id, title, description, status (open/in_progress/resolved/closed)

## Instalasi

1. Clone repository
```bash
git clone <repository-url>
cd property-management
```

2. Install dependencies
```bash
npm install
```

3. Setup environment variables
```bash
cp .env.example .env
# Edit .env dengan konfigurasi yang sesuai
```

4. Setup database
```bash
npm run db:push
npm run db:seed
```

5. Jalankan development server
```bash
npm run dev
```

## Akun Default

Setelah seeding database, Anda dapat login dengan:

**Admin:**
- Email: admin@property.com
- Password: admin123

**Owner:**
- Email: owner@property.com
- Password: owner123

## API Endpoints

### Authentication
- `POST /api/auth/register` - Registrasi user baru
- `GET/POST /api/auth/[...nextauth]` - NextAuth.js

### Properties
- `GET /api/properties` - List properti
- `POST /api/properties` - Tambah properti
- `GET/PUT/DELETE /api/properties/[id]` - CRUD properti spesifik

### Units
- `GET /api/units` - List unit dengan filter
- `POST /api/units` - Tambah unit baru

### Tenants
- `GET /api/tenants` - List penghuni
- `POST /api/tenants` - Tambah penghuni
- `GET/PUT/DELETE /api/tenants/[id]` - CRUD penghuni
- `POST /api/tenants/[id]/checkout` - Checkout penghuni

### Payments
- `GET /api/payments` - List pembayaran
- `POST /api/payments` - Tambah pembayaran
- `GET/PUT/DELETE /api/payments/[id]` - CRUD pembayaran

### Maintenance
- `GET /api/maintenance` - List maintenance
- `POST /api/maintenance` - Tambah maintenance
- `GET/PUT/DELETE /api/maintenance/[id]` - CRUD maintenance

### Tickets
- `GET /api/tickets` - List tickets
- `POST /api/tickets` - Buat ticket baru
- `GET/PUT/DELETE /api/tickets/[id]` - CRUD ticket

### Reports
- `GET /api/reports` - Generate laporan dengan filter

### Upload
- `POST /api/upload` - Upload file (gambar)

## Routes

### Public
- `/` - Redirect ke login atau dashboard
- `/login` - Halaman login

### Dashboard
- `/dashboard` - Dashboard utama (role-based)

### Admin Routes
- `/admin/properties` - Manajemen properti
- `/admin/tenants` - Manajemen penghuni
- `/admin/payments` - Manajemen pembayaran
- `/admin/maintenance` - Manajemen maintenance
- `/admin/tickets` - Sistem ticketing
- `/admin/reports` - Laporan & grafik

### Owner Routes
- `/owner/properties` - Manajemen properti (miliknya)
- `/owner/tenants` - Manajemen penghuni
- `/owner/payments` - Manajemen pembayaran
- `/owner/maintenance` - Manajemen maintenance
- `/owner/tickets` - Sistem ticketing
- `/owner/reports` - Laporan & grafik

## Deployment

1. Build aplikasi
```bash
npm run build
```

2. Jalankan production server
```bash
npm run start
```

## Kontribusi

1. Fork repository
2. Buat branch feature (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buka Pull Request

## License

Project ini dilisensikan under MIT License - lihat file [LICENSE](LICENSE) untuk detail.

## Support

Untuk support atau pertanyaan, silakan buat ticket di sistem ticketing atau hubungi admin.