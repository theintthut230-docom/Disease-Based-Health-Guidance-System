(function(){
  window.hgSupabaseRequired=true;
  const config=window.HEALTHGUIDE_SUPABASE_CONFIG||{};
  if(!window.supabase?.createClient||!config.url||!config.publishableKey){
    window.hgSupabaseReady=false;
    console.error('Supabase client/config is unavailable. Load supabase-config.js and the Supabase JS CDN first.');
    return;
  }
  window.hgSupabase=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  window.hgSupabaseReady=true;
})();
