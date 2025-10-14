# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Project Stack
- **Framework**: NestJS 11.1.6 with Node.js 18+
- **Language**: TypeScript with strict mode enabled
- **Package Manager**: pnpm (required)
- **Database**: Supabase with PostgreSQL
- **Authentication**: Supabase JWT with passport-jwt
- **External API**: OpenRouter backend proxy for AI models
- **Testing**: Jest with coverage reporting

## Non-Obvious Commands & Patterns

### Testing Commands
- **Run single test**: `pnpm run test -- --testNamePattern="test name"` (Jest rootDir is set to `src`, not project root)
- **Run specific test file**: `pnpm run test src/path/to/file.spec.ts`
- **Debug single test**: `pnpm run test:debug -- --testNamePattern="test name"`

### Code Style & Linting
- **ESLint uses endOfLine: "auto"** - requires `prettier/prettier` rule configuration for consistent line endings
- **Single quotes enforced** with trailing commas on all lines
- **TypeScript strict mode enabled** with `noImplicitAny: false` (manual any type checking)
- **Decorators required** for NestJS modules (experimentalDecorators: true, emitDecoratorMetadata: true)

### Database & Supabase Integration
- **Credits managed in cents** (internal unit) - all calculations use cents, not dollars
- **Credit deduction functions are database RPCs** - `deduct_user_credits()` and `add_user_credits()` handle atomic operations
- **Row Level Security (RLS) enabled** - all database queries respect user permissions automatically
- **User profiles auto-create** via `get_or_create_user_profile()` database function

### API Architecture Patterns
- **OpenRouter proxy pattern** - single server-side API key for all users, cost deducted from individual credits
- **Streaming responses processed line-by-line** - custom `ReadableStream` implementation for real-time token processing
- **Cost calculation has fallback** - if OpenRouter API pricing fails, uses $0.0001/token estimate
- **Credits deducted after successful API calls** - pre-check credits before API calls, deduct after completion

### Authentication & Security
- **JWT strategy defaults to 'jwt'** - configured globally via PassportModule
- **Rate limiting applies per IP** - 100 requests/minute globally (not per user)
- **Security headers set via middleware** - custom security middleware in `src/common/middleware/`

### Configuration Management
- **Zod validation for environment variables** - all env vars validated at startup via `envSchema.parse()`
- **Configuration loaded via NestJS ConfigModule** - uses `registerAs('app', ...)` pattern
- **Throttle settings dynamic** - TTL and limit configurable via environment variables
