export function recruitingMailto(action, { name, school, email, message }) {
  const subject = `Recruiting inquiry from ${name}, ${school}`;
  const body = `${message}\r\n\r\nReply email: ${email}`;
  return `${action}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
