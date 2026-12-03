// Helpers de papel seguros para uso no cliente (sem depender de db/next/server)
export function isGlobalAdmin(user: { role: string } | null | undefined): boolean {
  return user?.role === "ADMIN";
}

export function isAdminLike(user: { role: string } | null | undefined): boolean {
  return user?.role === "ADMIN" || user?.role === "COURT_ADMIN";
}
