import { Platform } from "react-native";
import { apiClient } from "@/lib/api/client";
import type {
  DocumentType,
  DocumentUploadResponse,
  VerificationRequestDto,
  VerificationSubmission,
} from "@/lib/api/types";

/**
 * KYC — upload an identity document, then submit a verification request. Approval (by an
 * admin) sets the user's fare type (STUDENT/SENIOR/DISABLED) so discounts apply.
 */

/** Upload a document image (multipart). Returns the new documentId to attach to a request. */
export async function uploadDocument(
  documentType: DocumentType,
  imageUri: string,
  purpose: string,
): Promise<DocumentUploadResponse> {
  // userId is NOT sent — the gateway injects the authenticated X-User-Id header.
  const form = new FormData();
  form.append("documentType", documentType);
  form.append("purpose", purpose);

  const filename = `document-${Date.now()}.jpg`;
  if (Platform.OS === "web") {
    // On web the {uri} object is not a real file — fetch it into a Blob.
    const blob = await (await fetch(imageUri)).blob();
    form.append("file", blob, filename);
  } else {
    form.append("file", { uri: imageUri, name: filename, type: "image/jpeg" } as unknown as Blob);
  }

  // Do NOT set Content-Type manually — the client must add the multipart boundary.
  const { data } = await apiClient.post<DocumentUploadResponse>("/api/v1/documents/upload", form);
  return data;
}

/** Submit a KYC verification request referencing uploaded document ids. */
export async function submitVerification(
  submission: VerificationSubmission,
): Promise<VerificationRequestDto> {
  const { data } = await apiClient.post<VerificationRequestDto>("/api/v1/verification/request", {
    kycStatus: "PENDING",
    ...submission,
  });
  return data;
}

/** A user's verification requests (latest first, if the backend sorts). */
export async function getVerificationRequests(userId: string): Promise<VerificationRequestDto[]> {
  const { data } = await apiClient.get<VerificationRequestDto[]>(`/api/v1/verification/user/${userId}`);
  return data ?? [];
}
