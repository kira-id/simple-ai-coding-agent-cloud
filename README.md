# Simple AI Coding Agent Cloud

A production-ready NestJS-based API server providing OpenAI-compatible Chat Completions API with Supabase authentication, OpenRouter backend, comprehensive error handling, and credits management system.

## Why This Repository

This repository provides a complete, production-ready solution for integrating AI-powered chat completions into your applications. It's designed for developers who need a secure, scalable, and easy-to-integrate API that works with existing Supabase authentication systems.

## Background

Many developers need AI capabilities but face challenges with:
- Complex authentication setups
- Managing API keys and usage limits
- Tracking costs and usage per user
- Ensuring security and rate limiting

This repository solves these problems by providing a complete backend solution that integrates with your existing Supabase setup.

## Use Cases

1. **AI-Powered Applications**: Add chat completions to your web or mobile apps
2. **Internal Tools**: Provide AI capabilities to your team with controlled access
3. **SaaS Products**: Offer AI features to your customers with usage-based pricing
4. **Prototyping**: Quickly test AI integrations without managing complex infrastructure

## Quick Start

```bash
# Clone and install
git clone <repository-url>
cd simple-ai-coding-agent-cloud
pnpm install

# Set up environment
cp .env.example .env
# Edit .env with your Supabase and OpenRouter credentials

# Run database migration
# Run supabase-migration.sql in your Supabase SQL editor

# Start development server
pnpm run start:dev
```

## Detailed Installation and Usage

### Prerequisites

- Node.js 18+ (LTS recommended)
- pnpm (recommended) or npm/yarn
- Supabase project with existing `profiles` table
- OpenRouter API key

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Set up environment:
```bash
cp .env.example .env
```

Edit `.env` with your actual values:
```env
NODE_ENV=development
PORT=3000

SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key

OPENROUTER_API_KEY=your_openrouter_api_key

INITIAL_CREDITS=10000
```

3. Database setup:
Run `supabase-migration.sql` in your Supabase SQL editor

### Running the Application

```bash
# Development
pnpm run start:dev

# Production
pnpm run build
pnpm run start:prod
```

### API Endpoints

**Authentication**: All endpoints require JWT authentication via `Authorization: Bearer <token>` header.

**Chat Completions**:
```
POST /chat/completions
```
OpenAI-compatible chat completions with full parameter support.

**Completions**:
```
POST /completions
```
Create completions with OpenRouter backend.

**Available Models**:
```
GET /models?search=<optional-search-term>
```
Get list of available AI models from OpenRouter.

**User Management**:
```
GET /users/profile     # Get user profile with credits
GET /users/credits     # Get current credit balance
```

**Credits**:
```
GET /credits/history          # Get credit transaction history
GET /credits/stats/:days      # Get usage statistics
```

## Development Progress

✅ Core API functionality
✅ Supabase authentication integration
✅ OpenRouter backend proxy
✅ Credits management system
✅ Rate limiting and security
✅ Comprehensive error handling
✅ Production logging

## What This Repository Doesn't Solve Yet

- User registration/onboarding flow
- Payment processing for credit purchases
- Advanced analytics dashboard
- Multi-tenancy support
- Webhook integrations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

### Code Quality Standards

- ESLint with strict TypeScript rules
- Prettier code formatting
- TypeScript strict mode
- Jest testing with coverage

## License

Apache-2.0 - See LICENSE file for details
