import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postConfirmTwoFactorVerification, postTwoFactorVerification } from '@/apis/twoFactor';
import { SessionChangedError } from '@/apis/instance';
import { twoFactorQueryOptions } from '@/queries/useTwoFactorQuery';
import type { TwoFactor } from '@/schemas/twoFactorSchema';
import type { TwoFactorCodeForm } from '@/schemas/twoFactorSessionSchema';
import { tokenStorage } from '@/utils/tokenStorage';

export const getTwoFactorDeliveryKey = (sessionId: number) =>
  ['two-factor', 'delivery', sessionId] as const;

export function useSendTwoFactorSessionMutation(listingApplicationId?: number) {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async () => {
      const sessionId = tokenStorage.getSessionId();
      const result = await postTwoFactorVerification(listingApplicationId);
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      await client.cancelQueries({ queryKey: twoFactorQueryOptions.queryKey });
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      client.setQueryData(getTwoFactorDeliveryKey(sessionId), result);
      client.setQueryData<TwoFactor>(twoFactorQueryOptions.queryKey, (current) =>
        current
          ? {
              ...current,
              remainingAttempts: result.remainingAttempts,
              maskedPhoneNumber: result.maskedPhoneNumber,
            }
          : current,
      );
      return result;
    },
  });
}
export function useConfirmTwoFactorSessionMutation(listingApplicationId?: number) {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (body: TwoFactorCodeForm) => {
      const sessionId = tokenStorage.getSessionId();
      const result = await postConfirmTwoFactorVerification(body, listingApplicationId);
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      await client.cancelQueries({ queryKey: twoFactorQueryOptions.queryKey });
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      client.setQueryData<TwoFactor>(twoFactorQueryOptions.queryKey, (current) =>
        current ? { ...current, verifiedUntil: result.verifiedUntil } : current,
      );
      await client.invalidateQueries({ queryKey: twoFactorQueryOptions.queryKey });
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      return result;
    },
  });
}
