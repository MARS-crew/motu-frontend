import { useQuery } from '@tanstack/react-query';

import { twoFactorQueryOptions } from '@/queries/useTwoFactorQuery';

export function useLoginCompletionQuery(isEnabled: boolean) {
  return useQuery({ ...twoFactorQueryOptions, enabled: isEnabled });
}
