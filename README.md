# Kira Cloud API

A production-ready NestJS-based API server providing OpenAI-compatible Chat Completions API with Supabase authentication, OpenRouter backend, comprehensive error handling, and credits management system.

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/kira-cloud/api)
[![License](https://img.shields.io/badge/license-UNLICENSED-red)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-blue)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11.1.6-red)](https://nestjs.com/)

## Features

- **OpenAI-Compatible Chat Completions API** - Full compatibility with OpenAI Chat Completions API including function calling, streaming, and advanced parameters
- **JWT Authentication** with Supabase integration using existing `profiles` table with enhanced security
- **OpenRouter Backend Proxy** - Server-side proxy to OpenRouter API with comprehensive parameter support (100+ models)
- **Credits System** with per-token deductions
- **Thread-based Conversations** support via `thread_id` parameter
- **Credits Purchase** functionality with predefined packages
- **Advanced Rate Limiting** using NestJS Throttler with configurable limits
- **Comprehensive Error Handling** with standardized error responses and custom exceptions
- **Security Middleware** with security headers and protection against common vulnerabilities
- **Usage Tracking** and analytics per user with detailed statistics
- **Production Logging** with structured logging and environment-based verbosity
- **Type-Safe Configuration** with Zod validation and environment variable management

## Architecture

### Backend Architecture
```
├── src/
│   ├── app.module.ts              # Root application module
│   ├── main.ts                    # Application bootstrap
│   ├── common/                    # Shared components
│   │   ├── dto/                   # Data Transfer Objects
│   │   ├── exceptions/            # Custom exceptions
│   │   ├── filters/               # Exception filters
│   │   ├── guards/                # Route guards
│   │   ├── interceptors/          # Response interceptors
│   │   ├── middleware/            # HTTP middleware
│   │   └── logger/                # Logging services
│   ├── auth/                      # Authentication module
│   ├── chat/                      # Chat completions API
│   ├── credits/                   # Credits management
│   ├── legacy/                    # Legacy API endpoints
│   ├── users/                     # User management
│   └── config/                    # Configuration management
```

### Key Design Decisions

**OpenRouter Backend Proxy**
- **Comprehensive Model Support**: Access to 100+ models from various providers (OpenAI, Anthropic, Google, etc.)
- **Cost Optimization**: Route to the best model for each use case automatically
- **Unified API**: Single API interface regardless of underlying model provider
- **Full Parameter Support**: Complete OpenAI Chat Completions API compatibility including function calling
- **Server Control**: Full control over API calls, responses, and usage tracking
- **Credit Management**: Direct usage tracking and credit deductions

**Security-First Approach**
- JWT authentication with Supabase integration
- Rate limiting with configurable thresholds
- Security headers and middleware protection
- Input validation with Zod schemas
- Structured error responses without information leakage

## Setup

### Prerequisites

- **Node.js**: 18+ (LTS recommended)
- **Package Manager**: pnpm (recommended) or npm/yarn
- **Supabase Project**: With existing `profiles`, `user_threads`, and `user_graph_state` tables
- **OpenRouter API Key**: From [OpenRouter](https://openrouter.ai/)

### Quick Start

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd kira-cloud
   pnpm install
   ```

2. **Environment setup:**
   ```bash
   cp .env.example .env
   ```

3. **Configure environment variables:**
   ```env
   NODE_ENV=development
   PORT=3000

   # Supabase Configuration
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key

   # OpenRouter Configuration
   OPENROUTER_API_KEY=your_openrouter_api_key

   # Credits Configuration
   INITIAL_CREDITS=100
   ```

4. **Database setup:**
   Run the SQL migration in `supabase-migration.sql` in your Supabase SQL editor.

5. **Development:**
   ```bash
   pnpm run start:dev
   ```

6. **Production build:**
   ```bash
   pnpm run build
   pnpm run start:prod
   ```

### Installation

1. Install dependencies:
```bash
pnpm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your actual values:
```env
NODE_ENV=development
PORT=3000

SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_jwt_secret

OPENROUTER_API_KEY=your_openrouter_api_key

INITIAL_CREDITS=100
```

3. Set up Supabase database:
Run the SQL migration in `supabase-migration.sql` in your Supabase SQL editor to add credits system to existing tables.

### Running the Application

```bash
# Development
pnpm run start:dev

# Production
pnpm run build
pnpm run start:prod
```

## API Endpoints

### Authentication
All endpoints require JWT authentication via `Authorization: Bearer <token>` header. The user is identified through the decoded JWT token from Supabase authentication.

### Chat Completions (OpenAI-Compatible)
```
POST /chat/completions
```
Create chat completions with full OpenAI API compatibility, including function calling, streaming, and all advanced parameters.

### Completions
```
POST /completions
```
Create completions with OpenRouter backend. Credits are deducted automatically for tokens used.

**Request Body:**
```json
{
  "messages": [
    {"role": "user", "content": "Hello!"}
  ],
  "model": "openai/gpt-4o",
  "thread_id": "optional-thread-id",
  "temperature": 0.7,
  "max_tokens": 1000
}
```


### Available Models
```
GET /models?search=<optional-search-term>
```
Get list of available AI models from OpenRouter. Returns top 20 models by default, filtered by search term if provided.

**Query Parameters:**
- `search` (optional): Filter models by name or ID

**Response:**
```json
[
  {
    "id": "openai/gpt-4o",
    "name": "GPT-4o",
    "description": "OpenAI's most advanced model",
    "context_length": 128000,
    "pricing": {
      "prompt": "0.000015",
      "completion": "0.00006"
    }
  },
  // ... up to 20 models
]
```


### User Management
```
GET /users/profile     # Get user profile with credits
GET /users/credits     # Get current credit balance
```

### Credits
```
GET /credits/history          # Get credit transaction history
GET /credits/stats/:days      # Get usage statistics
POST /credits/deduct          # Deduct credits (for external systems)
```

## Credits System

- **Initial Credits**: 100 credits per new user
- **Token Deduction**: 1 credit per TOKEN_PER_CREDIT tokens (automatic)

## Rate Limiting

- 100 requests per minute globally
- Applied per IP address

## Architecture

```
├── auth/           # JWT authentication with Supabase
├── users/          # User profile and credits management
├── chat/           # OpenAI-compatible Chat Completions API with full parameter support
├── completions/    # Completions API with OpenRouter backend
├── credits/        # Credits purchase and analytics
└── config/         # Environment configuration
```

## User Identification

The API identifies users through **JWT authentication**:

1. **JWT Token**: Clients send `Authorization: Bearer <jwt_token>` header
2. **Token Validation**: JWT is validated against Supabase authentication
3. **User Context**: Decoded token provides `user.id` for:
   - Credit validation and deduction
   - Usage tracking per user
   - Per-user analytics in OpenRouter requests
4. **Database**: User data stored in existing `profiles` table with credits

**Example Request:**
```bash
curl -X POST http://localhost:3000/chat/completions \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{"model": "openai/gpt-4o", "messages": [{"role": "user", "content": "Hello!"}]}'
```

## Security

### Authentication & Authorization
- **JWT Authentication**: Tokens validated against Supabase auth service
- **Row Level Security (RLS)**: Enabled on all database tables
- **Server-side API Key Management**: Secure handling of OpenRouter API keys
- **Credit Validation**: Pre-flight validation before API calls
- **Rate Limiting**: Configurable request throttling per IP/client

### Security Headers & Middleware
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`

### Error Handling
- Structured error responses without sensitive information leakage
- Comprehensive exception filters with proper HTTP status codes
- Logging of security-related events without exposing user data

### Best Practices Implemented
- Input validation using Zod schemas
- Type-safe configuration management
- Environment-based security settings
- Proper CORS configuration
- HTTPS enforcement in production

## Development

### Available Scripts
```bash
# Development
pnpm run start:dev          # Start development server with hot reload
pnpm run start:debug        # Start with debug mode
pnpm run start:prod         # Start production server

# Building
pnpm run build              # Build for production
pnpm run format             # Format code with Prettier
pnpm run lint               # Run ESLint with auto-fix

# Testing
pnpm run test               # Run unit tests
pnpm run test:watch         # Run tests in watch mode
pnpm run test:cov           # Run tests with coverage
pnpm run test:e2e           # Run end-to-end tests
```

### Project Structure
```
├── src/
│   ├── common/              # Shared utilities and components
│   │   ├── dto/            # Data Transfer Objects
│   │   ├── exceptions/     # Custom exception classes
│   │   ├── filters/        # Global exception filters
│   │   ├── guards/         # Authentication & authorization guards
│   │   ├── interceptors/   # Response transformation
│   │   ├── middleware/     # HTTP middleware
│   │   └── logger/         # Logging utilities
│   ├── config/             # Configuration management
│   ├── auth/               # Authentication module
│   ├── users/              # User management
│   ├── chat/               # Chat completions API
│   ├── credits/            # Credits system
│   └── legacy/             # Legacy API endpoints
├── test/                   # Test files
├── scripts/                # Utility scripts
└── supabase/               # Database migrations
```

## Database Integration

The system integrates seamlessly with your existing Supabase tables:

### Required Tables
- **`profiles`**: Extended with `credits` column for user balance tracking
- **`user_threads`**: Thread IDs used for conversation context
- **`user_graph_state`**: Graph state can include usage tracking
- **`credit_transactions`**: Purchase and usage transaction history
- **`usage_logs`**: Detailed API usage statistics

### Database Migrations
Run the provided `supabase-migration.sql` to add credits functionality to your existing schema.

## API Reference

See the [API Endpoints](#api-endpoints) section above for detailed request/response examples.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Quality
- **ESLint**: Configured for TypeScript with strict rules
- **Prettier**: Code formatting enforced
- **TypeScript**: Strict mode enabled
- **Testing**: Jest configuration with coverage reporting

## License

UNLICENSED - All Rights Reserved
