import { ADMIN_ROLES, type AdminRole, isAdminRole } from "./admin.ts"

export type BootstrapConfig = {
  adminEmail: string
  adminPassword: string
  adminRole: AdminRole
}

export type BootstrapParseResult =
  | { config: BootstrapConfig }
  | { error: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

// Production bootstrap is driven entirely by env vars. Validation errors only
// name the variable, never echo a password.
export function parseBootstrapEnv(
  env: Record<string, string | undefined>
): BootstrapParseResult {
  const problems: string[] = []

  const adminEmail = (env.BOOTSTRAP_ADMIN_EMAIL ?? "").trim().toLowerCase()
  if (!adminEmail) problems.push("BOOTSTRAP_ADMIN_EMAIL is required")
  else if (!EMAIL_RE.test(adminEmail)) problems.push("BOOTSTRAP_ADMIN_EMAIL is not a valid email")

  const adminPassword = env.BOOTSTRAP_ADMIN_PASSWORD ?? ""
  if (!adminPassword) problems.push("BOOTSTRAP_ADMIN_PASSWORD is required")
  else if (adminPassword.length < MIN_PASSWORD_LENGTH) {
    problems.push(`BOOTSTRAP_ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`)
  }

  const rawRole = (env.BOOTSTRAP_ADMIN_ROLE ?? "").trim() || "admin"
  if (!isAdminRole(rawRole)) {
    problems.push(`BOOTSTRAP_ADMIN_ROLE must be one of: ${ADMIN_ROLES.join(", ")}`)
  }

  if (problems.length) return { error: problems.join("; ") }

  return {
    config: {
      adminEmail,
      adminPassword,
      adminRole: rawRole as AdminRole,
    },
  }
}
