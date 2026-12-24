// The project URL and anon/publishable key are public client configuration.
// Never put a service_role key in a browser page.
window.INGREEN_SUPABASE_URL = 'https://yjkroxathymoiughbonq.supabase.co';
window.INGREEN_SUPABASE_ANON_KEY = 'sb_publishable_88Llp5vmGMpJyH7g9VhVHQ_i8jExgDt';

window.createIngreenSupabaseClient = function () {
  if (!window.supabase || !window.supabase.createClient) {
    throw new Error('Supabase client library did not load. Check your internet connection.');
  }
  if (!window.INGREEN_SUPABASE_ANON_KEY || window.INGREEN_SUPABASE_ANON_KEY.includes('PASTE_YOUR_')) {
    throw new Error('Add the project anon/publishable key to supabase-config.js first.');
  }
  return window.supabase.createClient(window.INGREEN_SUPABASE_URL, window.INGREEN_SUPABASE_ANON_KEY);
};
