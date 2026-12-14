// ------------------------------------------------------------------
// Site settings. Fill in the two Supabase values after the project is
// created (Supabase dashboard → Project Settings → API). The
// publishable ("anon") key is meant to be public; never put the
// service_role / secret key here.
// While these are blank, the site runs in PREVIEW mode with sample
// content so you can see the layout.
// ------------------------------------------------------------------
export const SITE = {
  supabaseUrl: 'https://mucifouwtigejpgrtxdr.supabase.co',
  supabaseAnonKey: 'sb_publishable_6yExLsHYx91kUze5DOM3Nw_FQYe0lN_',

  name: 'Jonathan G. Savich',
  linkedin: 'https://www.linkedin.com/in/Jonathan-Savich',
  // Add your social profiles; blank ones are hidden.
  social: {
    youtube: '',
    tiktok: '',
    instagram: '',
    x: '',
  },
};

export const isConfigured = () => Boolean(SITE.supabaseUrl && SITE.supabaseAnonKey);
