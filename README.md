# Project Nexus: A Superior Tuya Smart Home Controller

Welcome to the Project Nexus monorepo!

## Backend setup and Tuya Verification

1. **Environment Config**:
   Navigate to `backend` and copy `.env.example` to `.env`. Fill in your Tuya Developer API credentials and preferred region (`us`, `eu`, `cn`, `in`).

2. **Database Initialization**:
   Run `npm run db:migrate` in the `backend` folder to generate the SQLite schemas.

3. **Start Development Server**:
   Run `npm run dev` in the `backend` folder.

### Testing Tuya Connection
We will be adding verification commands here later. Right now we have built the Tuya Service using HMAC-SHA256 signature generation, auto token refresh, and basic discovery interfaces.
