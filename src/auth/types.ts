export interface SupabaseUser {
  id: string;
  email: string;
  role?: string;
  app_metadata?: any;
  user_metadata?: any;
}
