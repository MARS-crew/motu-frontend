import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteListingDraft } from '@/apis/listingDraft';
import { SessionChangedError } from '@/apis/instance';
import { LISTING_APPLICATIONS_QUERY_KEY } from '@/queries/useListingApplicationsQuery';
import { LISTING_DRAFTS_QUERY_KEY } from '@/queries/useListingDraftsQuery';
import { useListingDraftStore } from '@/stores/useListingDraftStore';
import { tokenStorage } from '@/utils/tokenStorage';

export function useDeleteListingDraftMutation() {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (id: number) => {
      const session = tokenStorage.getSessionId();
      await deleteListingDraft(id);
      if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
      // 삭제 중 진행된 목록 조회가 오래된 카드를 다시 표시하지 않게 합니다.
      await client.cancelQueries({ queryKey: ['listing-applications'] });
      if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
      client.removeQueries({ queryKey: ['listing-applications', 'draft', id] });
      client.removeQueries({ queryKey: ['listing-applications', 'detail', id] });
      useListingDraftStore.getState().deleteDraft(String(id));
      await Promise.all([
        client.invalidateQueries({ queryKey: LISTING_DRAFTS_QUERY_KEY }),
        client.invalidateQueries({ queryKey: LISTING_APPLICATIONS_QUERY_KEY }),
      ]);
      if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    },
  });
}
