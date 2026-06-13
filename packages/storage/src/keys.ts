const safeSegment = /^[A-Za-z0-9._-]+$/;

export function buildWhatsappMediaKey(input: {
  userId: string;
  messageId: string;
  extension: string;
}): string {
  assertSafeSegment("userId", input.userId);
  assertSafeSegment("messageId", input.messageId);
  assertSafeSegment("extension", input.extension);

  return `users/${input.userId}/messages/${input.messageId}/original.${input.extension}`;
}

function assertSafeSegment(name: string, value: string) {
  if (!value || !safeSegment.test(value) || value.includes("..")) {
    throw new Error(`Invalid ${name}`);
  }
}
