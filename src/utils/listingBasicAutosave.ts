import type { ListingBasicInfoForm, ListingImage } from '@/schemas/listingBasicInfoSchema';

export const LISTING_AUTOSAVE_DELAY = 2_000;

// 업로드 과정에서 추가되는 서버 ID는 사용자 입력 변경으로 취급하지 않습니다.
export function getListingBasicInputKey(values: ListingBasicInfoForm) {
  const imageKey = (image: ListingImage | null) =>
    image
      ? {
          uri: image.uri,
          name: image.name,
          size: image.size,
          mimeType: image.mimeType,
          width: image.width,
          height: image.height,
          isPreview: image.isPreview,
        }
      : null;
  return JSON.stringify({
    ...values,
    logo: imageKey(values.logo),
    coverImage: imageKey(values.coverImage),
  });
}
