# Kira Cloud Codex API

A NestJS-based API server for codex-like AI conversations with Supabase authentication, single OpenRouter key proxy, and credits management.

## Features

- **JWT Authentication** with Supabase integration using existing `profiles` table
- **Single OpenRouter Key Proxy** - Simple server-side API proxying
- **Credits System** with per-token deductions and external hourly platform usage tracking
- **Thread-based Conversations** support via `thread_id` parameter
- **Credits Purchase** functionality with predefined packages
- **Rate Limiting** using NestJS Throttler
- **Usage Tracking** and analytics per user

## Architecture Decision: Single Key Proxy

**Why Single Key Proxy?**
- **Simplicity**: One API key to manage, no provisioning complexity
- **Cost Control**: Direct usage tracking and credit deductions
- **Server Control**: Full control over API calls and responses
- **Easy Integration**: Simple proxy pattern familiar to developers

## Setup

### Prerequisites

- Node.js 18+
- Supabase project with existing `profiles`, `user_threads`, and `user_graph_state` tables
- OpenRouter API key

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
PLATFORM_HOURLY_RATE=1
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
All endpoints require JWT authentication via `Authorization: Bearer <token>` header.

### Codex Completions
```
POST /codex/completions
```
Create AI completions via OpenRouter proxy. Credits are deducted automatically for tokens used.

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

### Report Hourly Usage
```
POST /codex/usage
```
External systems can report platform usage time for credit deduction.

**Request Body:**
```json
{
  "hoursUsed": 2.5
}
```

### Available Models
```
GET /codex/models
```
Get list of available AI models from OpenRouter.

### User Management
```
GET /users/profile     # Get user profile with credits
GET /users/credits     # Get current credit balance
```

### Credits
```
GET /credits/packages         # Get available credit packages
POST /credits/purchase/:id    # Purchase credits
GET /credits/history          # Get credit transaction history
GET /credits/stats/:days      # Get usage statistics
```

## Credits System

- **Initial Credits**: 100 credits per new user
- **Token Deduction**: 1 credit per 1000 tokens (automatic)
- **Platform Usage**: 1 credit per hour (reported externally via `/codex/usage`)
- **Purchase Packages**:
  - Basic: 1000 credits for $5
  - Standard: 5000 credits for $20
  - Premium: 10000 credits for $35

## Rate Limiting

- 100 requests per minute globally
- Applied per IP address

## Architecture

```
├── auth/           # JWT authentication with Supabase
├── users/          # User profile and credits management
├── codex/         # OpenRouter proxy for completions + external usage reporting
├── credits/        # Credits purchase and analytics
└── config/         # Environment configuration
```

## Security

- JWT tokens validated against Supabase auth
- Row Level Security (RLS) enabled on all database tables
- Server-side API key management (single OpenRouter key)
- Credit validation before API calls

## Integration with Existing Schema

The system integrates seamlessly with your existing Supabase tables:
- `profiles`: Extended with `credits` column
- `user_threads`: Thread IDs used for conversation context
- `user_graph_state`: Graph state can include usage tracking

## Deployment

The application can be deployed to any Node.js hosting platform:

- Vercel
- Railway
- Render
- AWS/GCP/Azure
- Docker container

## License

MIT License
