# Kira Cloud API

A NestJS-based API server providing OpenAI-compatible Chat Completions API with Supabase authentication, OpenRouter backend, and credits management.

## Features

- **OpenAI-Compatible Chat Completions API** - Full compatibility with OpenAI Chat Completions API including function calling
- **JWT Authentication** with Supabase integration using existing `profiles` table
- **OpenRouter Backend Proxy** - Server-side proxy to OpenRouter API with comprehensive parameter support
- **Credits System** with per-token deductions and external hourly platform usage tracking
- **Thread-based Conversations** support via `thread_id` parameter (Codex endpoint)
- **Credits Purchase** functionality with predefined packages
- **Rate Limiting** using NestJS Throttler
- **Usage Tracking** and analytics per user

## Architecture Decision: OpenRouter Backend Proxy

**Why OpenRouter Backend?**
- **Comprehensive Model Support**: Access to 100+ models from various providers (OpenAI, Anthropic, Google, etc.)
- **Cost Optimization**: Route to the best model for each use case automatically
- **Unified API**: Single API interface regardless of underlying model provider
- **Full Parameter Support**: Complete OpenAI Chat Completions API compatibility including function calling
- **Server Control**: Full control over API calls, responses, and usage tracking
- **Credit Management**: Direct usage tracking and credit deductions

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
All endpoints require JWT authentication via `Authorization: Bearer <token>` header. The user is identified through the decoded JWT token from Supabase authentication.

### Chat Completions (OpenAI-Compatible)
```
POST /chat/completions
```
Create chat completions with full OpenAI API compatibility, including function calling, streaming, and all advanced parameters.

**Request Body:**
```json
{
  "model": "openai/gpt-4o",
  "messages": [
    {"role": "user", "content": "Hello!"}
  ],
  "stream": false,
  "temperature": 0.7,
  "max_tokens": 1000,
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "get_weather",
        "description": "Get current weather",
        "parameters": {
          "type": "object",
          "properties": {
            "location": {"type": "string"}
          },
          "required": ["location"]
        }
      }
    }
  ],
  "tool_choice": "auto"
}
```

**Response:**
```json
{
  "id": "chatcmpl-123",
  "object": "chat.completion",
  "created": 1677652288,
  "model": "openai/gpt-4o",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Hello! How can I help you?",
        "tool_calls": [...]
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 10,
    "completion_tokens": 20,
    "total_tokens": 30,
    "prompt_tokens_details": {...},
    "completion_tokens_details": {...}
  }
}
```

### Legacy Completions (Legacy)
```
POST /completions
```
Legacy completions endpoint. Credits are deducted automatically for tokens used.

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
POST /usage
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
GET /models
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
- **Platform Usage**: 1 credit per hour (reported externally via `/usage`)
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
├── chat/           # OpenAI-compatible Chat Completions API with full parameter support
├── legacy/         # Legacy completions + external usage reporting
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

- JWT tokens validated against Supabase auth
- Row Level Security (RLS) enabled on all database tables
- Server-side API key management (single OpenRouter key)
- Credit validation before API calls

## Integration with Existing Schema

The system integrates seamlessly with your existing Supabase tables:
- `profiles`: Extended with `credits` column
- `user_threads`: Thread IDs used for conversation context
- `user_graph_state`: Graph state can include usage tracking
