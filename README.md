# Ia - Digital Content Marketplace

A full-stack digital content marketplace with Node.js backend and Android frontend applications (Store and Admin Dashboard).

## Project Structure

```
Ia/
├── backend/          # Node.js + Fastify API server
│   ├── routes/       # API endpoints (auth, resources, reviews, payments, webhooks)
│   ├── services/     # Payment provider integration & S3 access
│   ├── migrations/   # SQL database schema
│   ├── server.js     # Main server entry point
│   └── db.js         # PostgreSQL connection
│
└── android/          # Android applications
    ├── app-store/    # User-facing storefront app
    └── app-dashboard/# Admin CRUD management app
```

## Backend Setup

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 12+
- Coinbase Commerce account (for payments)
- Optional: AWS S3 (for presigned download URLs)

### Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

4. Configure environment variables in `.env`:
   ```env
   PORT=3000
   HOST=0.0.0.0
   DATABASE_URL=postgresql://user:password@localhost:5432/ia_db
   JWT_SECRET=your-secret-key-here
   COINBASE_API_KEY=your-coinbase-api-key
   COINBASE_WEBHOOK_SECRET=your-coinbase-webhook-secret
   
   # Optional S3 configuration
   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=your-key
   AWS_SECRET_ACCESS_KEY=your-secret
   AWS_S3_BUCKET=your-bucket
   ```

### Database Setup

1. Create the database:
   ```bash
   createdb ia_db
   ```

2. Run the migration:
   ```bash
   psql -d ia_db -f migrations/001_init.sql
   ```

   This creates:
   - `users` table (email, password_hash, role)
   - `resources` table (digital products with price, download URLs, media)
   - `reviews` table (ratings and comments)
   - `payments` table (payment tracking with provider integration)

### Running the Backend

Development mode (with auto-reload on Node 18+):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Server will be available at `http://localhost:3000` by default.

### API Endpoints

#### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user (requires auth)

#### Resources (Digital Products)
- `GET /api/resources` - List all resources with ratings
- `GET /api/resources/:id` - Get resource details
- `POST /api/resources` - Create resource (admin only)
- `PATCH /api/resources/:id` - Update resource (admin only)
- `DELETE /api/resources/:id` - Delete resource (admin only)

#### Reviews
- `GET /api/reviews/resource/:resourceId` - Get reviews for a resource
- `POST /api/reviews` - Create/update review (requires auth)
- `GET /api/reviews/resource/:resourceId/my-review` - Get user's review
- `DELETE /api/reviews/:id` - Delete review

#### Payments
- `POST /api/payments/checkout` - Create checkout session (requires auth)
- `GET /api/payments/:id` - Get payment details
- `GET /api/payments/status/:resourceId` - Check payment status for resource
- `GET /api/payments/download/:resourceId` - Get download URL (requires confirmed payment)

#### Webhooks
- `POST /api/webhooks/coinbase` - Coinbase Commerce webhook handler

## Payment Flow

1. **User Initiates Purchase**: User clicks "Purchase" on a resource
2. **Checkout Creation**: Frontend calls `POST /api/payments/checkout` with resource ID
3. **Redirect to Coinbase**: User is redirected to Coinbase Commerce hosted checkout page
4. **User Completes Payment**: User pays with cryptocurrency via Coinbase
5. **Webhook Notification**: Coinbase sends webhook to `/api/webhooks/coinbase`
6. **Status Update**: Backend verifies webhook signature and updates payment status
7. **Access Granted**: User can download the resource via `GET /api/payments/download/:resourceId`

### Configuring Coinbase Webhook

1. Log into your Coinbase Commerce dashboard
2. Go to Settings → Webhook subscriptions
3. Add your webhook URL: `https://yourdomain.com/api/webhooks/coinbase`
4. Copy the webhook secret to your `.env` file as `COINBASE_WEBHOOK_SECRET`

## Android Setup

### Prerequisites

- Android Studio Hedgehog (2023.1.1) or later
- JDK 17
- Android SDK with minimum API 24 (Android 7.0)

### Installation

1. Open Android Studio
2. Open the `android` folder as an Android project
3. Create `local.properties` file in `android/` directory:
   ```properties
   sdk.dir=/path/to/your/Android/sdk
   ```

4. Sync Gradle files

### Configuration

Update the API base URL in each app's `build.gradle`:

**For Emulator (default):**
```gradle
buildConfigField "String", "API_BASE_URL", "\"http://10.0.2.2:3000/api\""
```

**For Physical Device:**
```gradle
buildConfigField "String", "API_BASE_URL", "\"http://your-ip:3000/api\""
```

### Building the Apps

#### Store App (User Storefront)

```bash
cd android
./gradlew :app-store:assembleDebug
```

The APK will be in `app-store/build/outputs/apk/debug/`

#### Dashboard App (Admin)

```bash
cd android
./gradlew :app-dashboard:assembleDebug
```

The APK will be in `app-dashboard/build/outputs/apk/debug/`

### Running on Device/Emulator

In Android Studio:
1. Select either `app-store` or `app-dashboard` from the configuration dropdown
2. Select your target device/emulator
3. Click Run (Shift+F10)

### App Features

#### Store App (`app-store`)
- Browse digital resources/products
- View resource details with reviews and ratings
- Purchase resources via Coinbase Commerce (opens in Custom Tabs)
- Check payment status
- View reviews from other users

#### Dashboard App (`app-dashboard`)
- Admin login
- View all resources
- Create new resources
- Delete resources
- Basic CRUD operations for content management

## Security Considerations

### Implemented Security Features

1. **JWT Authentication**: All protected endpoints require valid JWT tokens
2. **Password Hashing**: Passwords are hashed with bcrypt (10 rounds)
3. **Webhook Signature Verification**: Coinbase webhooks verified with HMAC SHA-256
4. **Role-Based Access Control**: Admin-only endpoints enforced
5. **SQL Injection Prevention**: Parameterized queries via pg library
6. **HTTPS Recommended**: Use SSL/TLS in production (configure via proxy/load balancer)
7. **Presigned URLs**: S3 downloads use time-limited presigned URLs (optional)

### Security Recommendations for Production

⚠️ **This is a scaffold/starter project. Before deploying to production:**

1. **JWT Secret**: Set a strong `JWT_SECRET` environment variable (the app will warn if not set)
2. **Webhook Raw Body**: Install `@fastify/raw-body` plugin for proper webhook signature verification
3. **Rate Limiting**: Add rate limiting middleware (e.g., `@fastify/rate-limit`)
4. **Input Validation**: Add request validation schemas (e.g., `@fastify/schema`)
5. **CORS Configuration**: Restrict CORS origins to your frontend domains
6. **Environment Variables**: Never commit `.env` files; use secure secrets management
7. **Database SSL**: Enable `DB_SSL=true` for production PostgreSQL connections
8. **Refresh Tokens**: Implement refresh token rotation for better session management
9. **API Keys Rotation**: Regularly rotate Coinbase API keys and webhook secrets
10. **Monitoring & Logging**: Add comprehensive logging and monitoring
11. **Error Handling**: Don't expose internal errors to clients
12. **Content Security**: Scan uploaded files for malware if accepting user uploads

## Development Notes

### Testing the Backend

Health check:
```bash
curl http://localhost:3000/health
```

Create admin user:
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123","role":"admin"}'
```

### Common Issues

**Backend won't start:**
- Check PostgreSQL is running
- Verify `DATABASE_URL` in `.env`
- Ensure migration has been run

**Android build fails:**
- Verify `local.properties` has correct SDK path
- Run `./gradlew clean` and sync again
- Check you're using JDK 17

**Payments not working:**
- Verify `COINBASE_API_KEY` is set correctly
- Check webhook secret is configured
- Ensure your server is publicly accessible for webhooks (use ngrok for local testing)

**Download URLs not working:**
- If using S3: Verify AWS credentials and bucket permissions
- If using direct URLs: Ensure URLs are publicly accessible or implement proper auth

## Technology Stack

### Backend
- **Framework**: Fastify 4.x (fast, low-overhead web framework)
- **Database**: PostgreSQL with `pg` driver
- **Authentication**: JWT via `@fastify/jwt`
- **Password Hashing**: bcryptjs
- **Payment Provider**: Coinbase Commerce API
- **Optional Storage**: AWS S3 with presigned URLs

### Android
- **Language**: Kotlin
- **UI Framework**: Jetpack Compose (Material 3)
- **Architecture**: MVVM with ViewModels
- **Networking**: Retrofit 2 + Moshi
- **Image Loading**: Coil
- **Custom Tabs**: AndroidX Browser for checkout URLs

## License

ISC

## Support

For issues and questions, please open an issue on the GitHub repository.