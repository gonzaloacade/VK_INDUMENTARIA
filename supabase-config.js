// Configuración pública de VK INDUMENTARIA. La clave publicable puede estar en el navegador.
const SUPABASE_URL = "https://acuerdeosspmzcjmfwaz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_eEEU_NwyezEVJeaW7irVXg_PTE4vcsa";
window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
