import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
// Supabase mudou a nomenclatura das chaves ao introduzir as publishable keys.
// Mantemos aliases para ambientes já configurados com os nomes antigos.
const supabasePublishableKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_KEY;
const supabaseSecretKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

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
  requireEnvironment("SUPABASE_PUBLISHABLE_KEY (ou SUPABASE_ANON_KEY)", supabasePublishableKey);
  requireEnvironment("SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY)", supabaseSecretKey);
}

/**
 * Cliente exclusivo do backend. A chave secreta nunca deve ser exposta ao navegador.
 */
export function getSupabaseAdmin() {
  if (!adminClient) {
    adminClient = createClient(
      requireEnvironment("SUPABASE_URL", supabaseUrl),
      requireEnvironment("SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY)", supabaseSecretKey),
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
      requireEnvironment("SUPABASE_PUBLISHABLE_KEY (ou SUPABASE_ANON_KEY)", supabasePublishableKey),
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
