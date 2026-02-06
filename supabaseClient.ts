
import { createClient } from '@supabase/supabase-js';

// Helper to safely get credentials from storage or env
const getSupabaseCredentials = () => {
  const storedUrl = typeof window !== 'undefined' ? window.localStorage.getItem('sb_url') : null;
  const storedKey = typeof window !== 'undefined' ? window.localStorage.getItem('sb_key') : null;

  // Validate stored URL to prevent crashes
  let validStoredUrl = null;
  if (storedUrl) {
    try {
      new URL(storedUrl);
      validStoredUrl = storedUrl;
    } catch (e) {
      console.warn("Stored Supabase URL is invalid, reverting to default.");
    }
  }

  const supabaseUrl = validStoredUrl || process.env.REACT_APP_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseKey = storedKey || process.env.REACT_APP_SUPABASE_ANON_KEY || 'placeholder-key';

  return { supabaseUrl, supabaseKey };
};

const { supabaseUrl, supabaseKey } = getSupabaseCredentials();

export const supabase = createClient(supabaseUrl, supabaseKey);
