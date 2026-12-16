import type { EvidenceItem, ListingEvidenceForm } from '@/schemas/listingEvidenceSchema';

export type ListingApplicationStatus =
  'draft' | 'received' | 'reviewing' | 'supplementRequested' | 'approved' | 'rejected' | 'expired';

export type ListingApplicationFilter = 'all' | ListingApplicationStatus;

type ListingSubmittedApplicationBase = {
  id: string;
  name: string;
  submittedDate: string;
  receiptNumber?: string;
};

export type ListingSubmittedApplication = ListingSubmittedApplicationBase &
  (
    | { status: 'received'; submittedAt: string; evidenceItems: EvidenceItem[] }
    | {
        status: 'supplementRequested';
        receiptNumber: string;
        supplementDeadline: string;
        adminOpinion: string;
        evidence: ListingEvidenceForm;
      }
    | {
        status: 'reviewing';
        receiptNumber: string;
        supplementSubmittedAt: string;
        evidence: ListingEvidenceForm;
      }
    | { status: 'approved' }
    | { status: 'rejected' }
  );

export type ListingApplicationListItem = {
  id: string;
  name: string;
  savedDate: string;
  lastSavedAt: string;
} & (
  | { status: 'draft'; step: 1 | 2 | 3 | 4 }
  | { status: Exclude<ListingApplicationStatus, 'draft'>; submittedDate: string | null }
);
