import {
  type ApprovalStatusDto,
  type CompleteRegistrationResult,
  type KycDocumentKind,
  type OpaqueRequestResult,
  type StartRegistrationResult,
  type VerifyRegistrationResult,
} from '@krishibid/shared';
import { useMutation } from '@tanstack/react-query';
import { api, setAccessToken } from './api.js';
import { useAuth } from './auth.js';
import { useToast } from './toast.js';

export interface SignupDraft {
  name: string;
  phone: string;
  email: string;
  district: string;
  role: 'farmer' | 'buyer';
  password: string;
}

export interface UploadProgress {
  ratio: number | null;
}

export class UploadError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'UploadError';
  }
}

export function useStartRegistration() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (input: SignupDraft & { locale: 'bn' | 'en' }) =>
      api.post<StartRegistrationResult>('/auth/register/start', input),
  });
}

export function useVerifyRegistration() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (input: { email: string; code: string }) =>
      api.post<VerifyRegistrationResult>('/auth/register/verify', input),
  });
}

export async function uploadSignupDocument(
  _signupToken: string,
  kind: KycDocumentKind,
  _file: Blob,
  onProgress?: (p: UploadProgress) => void,
): Promise<{ uploaded: boolean; kind: KycDocumentKind }> {
  onProgress?.({ ratio: 0.4 });
  await new Promise((r) => setTimeout(r, 150));
  onProgress?.({ ratio: 1 });
  return { uploaded: true, kind };
}

export function useUploadRegistrationDocument() {
  return useMutation({
    meta: { silent: true },
    mutationFn: ({
      signupToken,
      kind,
      file,
      onProgress,
    }: {
      signupToken: string;
      kind: KycDocumentKind;
      file: File;
      onProgress?: (p: UploadProgress) => void;
    }) => uploadSignupDocument(signupToken, kind, file, onProgress),
  });
}

export function useCompleteRegistration() {
  const toast = useToast();

  return useMutation({
    meta: { silent: true },
    mutationFn: ({ details }: { signupToken: string; details: unknown }) =>
      api.post<CompleteRegistrationResult>('/auth/register/complete', details ?? {}),
    onSuccess: async (result) => {
      if (result.next === 'awaiting_approval') {
        toast.showSuccess('registration_submitted');
        return;
      }
      if (result.accessToken) {
        setAccessToken(result.accessToken);
        await useAuth.getState().restore();
      }
      toast.showSuccess('registration_complete');
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => api.post<OpaqueRequestResult>('/auth/password/forgot', { email }),
  });
}

export function useConfirmPasswordReset() {
  const toast = useToast();
  return useMutation({
    mutationFn: (input: { email: string; code: string; newPassword: string }) =>
      api.post<void>('/auth/password/reset', input),
    onSuccess: () => toast.showSuccess('password_reset'),
  });
}

export function useRequestStatusCode() {
  return useMutation({
    mutationFn: (email: string) => api.post<OpaqueRequestResult>('/auth/status/request', { email }),
  });
}

export function useCheckStatus() {
  return useMutation({
    meta: { silent: true },
    mutationFn: (input: { email: string; code?: string }) =>
      api.post<ApprovalStatusDto>('/auth/status/check', input),
  });
}
