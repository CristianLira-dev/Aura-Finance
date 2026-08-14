import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

function requireEnvironment(name, value) {
  if (!value) {
    throw new Error(`${name} não está configurada.`);
  }
  return value;
}

const clientOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
};

let adminClient;
let publicClient;

export function validateSupabaseEnvironment() {
  requireEnvironment("SUPABASE_URL", supabaseUrl);
  requireEnvironment("SUPABASE_PUBLISHABLE_KEY", supabasePublishableKey);
  requireEnvironment("SUPABASE_SECRET_KEY", supabaseSecretKey);
}

/**
 * Cliente exclusivo do backend. A chave secreta nunca deve ser exposta ao navegador.
 */
export function getSupabaseAdmin() {
  if (!adminClient) {
    adminClient = createClient(
      requireEnvironment("SUPABASE_URL", supabaseUrl),
      requireEnvironment("SUPABASE_SECRET_KEY", supabaseSecretKey),
      clientOptions,
    );
  }
  return adminClient;
}

/**
 * Cliente usado para fluxos de autenticação que retornam a sessão do usuário.
 */
export function getSupabasePublic() {
  if (!publicClient) {
    publicClient = createClient(
      requireEnvironment("SUPABASE_URL", supabaseUrl),
      requireEnvironment("SUPABASE_PUBLISHABLE_KEY", supabasePublishableKey),
      clientOptions,
    );
  }
  return publicClient;
}

export async function verifySupabaseConnection() {
  const { error } = await getSupabaseAdmin().from("transactions").select("id", { head: true, count: "exact" }).limit(1);
  if (error && error.code !== "42P01") {
    throw error;
  }
}
