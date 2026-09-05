import { createClient } from "@supabase/supabase-js";
import { createJwtValidationError, inspectJwtAccessToken } from "./jwt-token.js";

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

function installAccessTokenGuard(client) {
  if (!client?.auth?.getUser || client.auth.__auraJwtGuardInstalled) return client;

  const getUserFromSupabase = client.auth.getUser.bind(client.auth);
  client.auth.getUser = async (accessToken) => {
    const inspection = inspectJwtAccessToken(accessToken);
    if (!inspection.valid) {
      return {
        data: { user: null },
        error: createJwtValidationError(inspection),
      };
    }

    // Esta chamada é a autoridade criptográfica: o Supabase verifica assinatura,
    // validade da sessão e revogação do access token recebido.
    const result = await getUserFromSupabase(inspection.token);
    if (result?.error || !result?.data?.user) return result;

    if (String(result.data.user.id) !== String(inspection.claims.sub)) {
      return {
        data: { user: null },
        error: createJwtValidationError({
          reason: "subject_mismatch",
          message: "Token JWT não corresponde ao usuário autenticado.",
        }),
      };
    }

    return result;
  };

  Object.defineProperty(client.auth, "__auraJwtGuardInstalled", {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false,
  });

  return client;
}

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
    installAccessTokenGuard(publicClient);
  }
  return publicClient;
}

export async function verifySupabaseConnection() {
  const { error } = await getSupabaseAdmin().from("transactions").select("id", { head: true, count: "exact" }).limit(1);
  if (error && error.code !== "42P01") {
    throw error;
  }
}
