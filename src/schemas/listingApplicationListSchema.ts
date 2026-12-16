import { z } from 'zod';

import { listingApplicationDetailSchema } from '@/schemas/listingApplicationDetailSchema';

export const listingApplicationListItemSchema = z.object({
  id: z.number().int().positive(),
  status: listingApplicationDetailSchema.shape.status,
  statusLabel: z.string(),
  serviceName: z.string().nullable(),
  applicationNumber: z.string().nullable(),
  submittedAt: z.iso.datetime({ offset: true }).nullable(),
  currentStep: z.number().int(),
  lastSavedAt: z.iso.datetime({ offset: true }),
});

export const listingApplicationListSchema = z.object({
  items: z.array(listingApplicationListItemSchema),
  nextCursor: z.string().nullable(),
});

export type ListingApplicationServerStatus = z.infer<
  typeof listingApplicationListItemSchema
>['status'];
export type ListingApplicationSummary = z.infer<typeof listingApplicationListItemSchema>;
export type ListingApplicationList = z.infer<typeof listingApplicationListSchema>;
