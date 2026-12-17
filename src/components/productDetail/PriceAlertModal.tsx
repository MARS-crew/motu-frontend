import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, TextInput, View } from 'react-native';

import {
  ProductDetailDialogButtons,
  ProductDetailDialog,
} from '@/components/productDetail/ProductDetailDialog';
import { priceAlertSchema, type PriceAlertForm } from '@/schemas/priceAlertSchema';
import { getApiErrorMessage } from '@/utils/apiError';
import { formatPoint, getChangeColorClass } from '@/utils/formatNumber';
import { formatOrderNumberInput } from '@/utils/order';

type PriceAlertModalProps = {
  isVisible: boolean;
  currentPrice: number;
  changeRate: number;
  // 켜져 있거나 이미 울린 알림의 가격이 있으면 수정 모달로 열립니다.
  alertPrice: number | null;
  // 이미 울려서 꺼진 알림이면 true입니다. 같은 가격으로 저장해도 다시 켜집니다.
  isTriggered: boolean;
  onClose: () => void;
  // 저장에 실패하면 서버 오류 문구를 입력창 아래에 보여줍니다.
  onSubmit: (price: number) => Promise<void>;
  onReleasePress: () => void;
};

export function PriceAlertModal({
  isVisible,
  currentPrice,
  changeRate,
  alertPrice,
  isTriggered,
  onClose,
  onSubmit,
  onReleasePress,
}: PriceAlertModalProps) {
  const isEditing = alertPrice !== null;
  const initialPrice = (alertPrice ?? currentPrice).toLocaleString('ko-KR');
  const filledPriceRef = useRef<string | null>(null);
  const {
    control,
    getValues,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PriceAlertForm>({
    resolver: zodResolver(priceAlertSchema),
    defaultValues: { price: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  // 열릴 때마다 설정 가격(없으면 현재가)을 초기값으로 채우고, 취소한 입력값은 남기지 않습니다.
  // 열려 있는 동안 시세가 바뀌면 새 값으로 채우되, 직접 입력한 값이 있으면 그대로 둡니다.
  useEffect(() => {
    if (!isVisible) {
      filledPriceRef.current = null;
      return;
    }
    const hasTyped =
      filledPriceRef.current !== null && getValues('price') !== filledPriceRef.current;
    if (hasTyped) return;
    filledPriceRef.current = initialPrice;
    reset({ price: initialPrice });
  }, [isVisible, initialPrice, getValues, reset]);

  const handleConfirm = () => {
    if (isSubmitting) return;
    void handleSubmit(async ({ price }) => {
      try {
        await onSubmit(Number(price.replaceAll(',', '')));
      } catch (error) {
        setError('price', { message: getApiErrorMessage(error) });
      }
    })();
  };

  return (
    <ProductDetailDialog
      isVisible={isVisible}
      title={isEditing ? '지정가 알림' : '지정가 알림 설정'}
      onClose={onClose}
    >
      <View className="mt-4 flex-row items-center justify-between">
        <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-grey">
          현재가
        </Text>
        <Text
          className={`pr-3 font-pretendard-bold text-[15px] leading-5 ${getChangeColorClass(changeRate)}`}
        >
          {formatPoint(currentPrice)}
        </Text>
      </View>

      <Text className="mt-4 font-pretendard-bold text-[13px] leading-[18px] text-motu-black">
        설정 가격
      </Text>
      <Controller
        control={control}
        name="price"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <View
            className={`mt-2 h-[48.5px] flex-row items-center rounded-md border pl-[13px] pr-[11px] ${
              errors.price ? 'border-motu-red' : 'border-motu-grey-lighter'
            }`}
          >
            <TextInput
              ref={ref}
              value={value}
              onChangeText={(text) => onChange(formatOrderNumberInput(text))}
              onBlur={onBlur}
              keyboardType="number-pad"
              accessibilityLabel="설정 가격"
              className="h-full flex-1 py-0 pr-1 text-right font-pretendard-semibold text-[15px] text-motu-black outline-none text-no-font-padding"
            />
            <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-grey">
              P
            </Text>
          </View>
        )}
      />
      <Text
        className={`mt-2 font-pretendard-medium text-[11px] leading-[14px] ${
          errors.price ? 'text-motu-red' : 'text-motu-grey'
        }`}
      >
        {errors.price?.message ??
          (isTriggered
            ? '이미 울린 알림이에요. 수정하면 다시 1회 알림'
            : '설정 가격에 최초 도달 시 1회 알림')}
      </Text>

      <ProductDetailDialogButtons
        secondaryTitle={isEditing ? '알림 해제' : '취소'}
        primaryTitle={isEditing ? '알림 수정' : '알림 설정'}
        onSecondaryPress={isEditing ? onReleasePress : onClose}
        onPrimaryPress={handleConfirm}
      />
    </ProductDetailDialog>
  );
}
