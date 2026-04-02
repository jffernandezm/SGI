import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xfclezzujaiorqiznvxb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmY2xlenp1amFpb3JxaXpudnhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc2MDQ4NjYsImV4cCI6MjA3MzE4MDg2Nn0.dy3dNA_EEwx6KWFtN1fAaJBWlqq_wzrtg93KXezVxfI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);