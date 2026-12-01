export function getGuestGreeting(guestName, guestMessage) {
  const recipient = guestName?.trim() || 'Nama tamu'
  const message = guestMessage?.trim()
  const greeting = `Kepada Yth. ${recipient}`

  return message ? `${greeting}\n${message}` : greeting
}
