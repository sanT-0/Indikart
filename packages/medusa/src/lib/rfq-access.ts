// Private RFQ attachment lookup shared by owner/vendor/admin download routes.
export async function canReadAttachment(
  scope: any,
  rfqId: string,
  attachmentId: string
): Promise<{
  id: string
  rfq_id: string
  file_name: string
  mime_type: string
  byte_size: number
  content_base64: string | null
} | null> {
  const rfqService = scope.resolve("rfq") as any
  let attachment: any
  try {
    attachment = await rfqService.retrieveRfqAttachment(attachmentId)
  } catch {
    return null
  }
  if (!attachment || attachment.rfq_id !== rfqId) return null
  return {
    id: attachment.id,
    rfq_id: attachment.rfq_id,
    file_name: attachment.file_name,
    mime_type: attachment.mime_type,
    byte_size: attachment.byte_size,
    content_base64: attachment.content_base64 ?? null,
  }
}
