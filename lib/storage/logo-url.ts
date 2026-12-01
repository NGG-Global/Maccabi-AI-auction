/**
 * The logo bucket and public URLs. Kept apart from ./logo (upload checks
 * and their messages) so the phones' RoomBrand downloads only this.
 */

export const LOGO_BUCKET = 'auction-logos'

/** Public URL of a stored logo, or null when the room has none. */
export function logoPublicUrl(logoPath: string | null | undefined, supabaseUrl: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL): string | null {
  if (!logoPath || !supabaseUrl) return null
  const base = supabaseUrl.replace(/\/+$/, '')
  return `${base}/storage/v1/object/public/${LOGO_BUCKET}/${logoPath.split('/').map(encodeURIComponent).join('/')}`
}
