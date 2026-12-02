import { createHmac, timingSafeEqual } from "node:crypto"

function tokenAdmin() {
  const senha = process.env.ADMIN_PASSWORD || ""
  if (!senha) return ""
  return createHmac("sha256", senha).update("fiscalprobr-admin").digest("hex")
}

export function cookieAdmin() {
  const token = tokenAdmin()
  if (!token) return ""
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
  return `fiscalprobr_admin=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1209600${secure}`
}

export function pedidoAdmin(request: Request) {
  const token = tokenAdmin()
  if (!token) return false
  const header = request.headers.get("cookie") || ""
  const found = header.split(";").map((parte) => parte.trim()).find((parte) => parte.startsWith("fiscalprobr_admin="))
  if (!found) return false
  const value = found.slice("fiscalprobr_admin=".length)
  const left = Buffer.from(value)
  const right = Buffer.from(token)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}
