const VISITOR_STORAGE_KEY = 'giftly.visitorId'

export function getVisitorId(): string {
  const stored = window.localStorage.getItem(VISITOR_STORAGE_KEY)
  if (stored) return stored
  const visitorId = crypto.randomUUID()
  window.localStorage.setItem(VISITOR_STORAGE_KEY, visitorId)
  return visitorId
}
