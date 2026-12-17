import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';
import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTwoFactorGate } from '@/hooks/useTwoFactorGate';
import { getAuthError } from '@/utils/authError';
import { Button } from '@/components/Button';
import { OrderCompleteStep } from '@/components/productDetail/OrderCompleteStep';
import { OrderConfirmStep } from '@/components/productDetail/OrderConfirmStep';
import { OrderInputStep } from '@/components/productDetail/OrderInputStep';
import { Toast } from '@/components/Toast';
import { ORDER_SIDE_STYLES } from '@/constants/order';
import { useCreateOrderMutation } from '@/queries/useCreateOrderMutation';
import { createOrderSchema, type OrderForm } from '@/schemas/orderSchema';
import type { OrderAvailability, OrderSide, OrderStep, SubmittedOrder } from '@/types/order';
import {
  formatOrderedAt,
  getOrderAmounts,
  getOrderErrorMessage,
  parseOrderNumber,
} from '@/utils/order';

cssInterop(Image, { className: 'style' });

type OrderSheetProps = {
  side: OrderSide;
  stockId: number;
  productName: string;
  currentPrice: number;
  changeRate: number;
  availability: OrderAvailability;
  onClose: () => void;
  onHistoryPress: (isFilled: boolean) => void;
};

const BOTTOM_PADDING = 24;
// 토스트는 시트 위쪽 바깥에 띄웁니다. 시트 하단 버튼 위에 띄우면 바로 위의 총 주문 금액을 가립니다.
const TOAST_GAP = 16;
const TOAST_HEIGHT = 48;
// 키보드가 열리면 현재가 상자만큼 올려, 입력칸부터 총 주문 금액까지 스크롤 없이 보이게 합니다.
const KEYBOARD_SCROLL_OFFSET = 106;

export function OrderSheet({
  side,
  stockId,
  productName,
  currentPrice,
  changeRate,
  availability,
  onClose,
  onHistoryPress,
}: OrderSheetProps) {
  const { top, bottom } = useSafeAreaInsets();
  const [containerHeight, setContainerHeight] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const security = useTwoFactorGate();
  const [step, setStep] = useState<OrderStep>('input');
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const sideStyle = ORDER_SIDE_STYLES[side];
  const { tickSize, minQuantity, feeRate, availablePoints, sellableQuantity } = availability;
  const { mutateAsync: createOrder, isPending: isSubmitting } = useCreateOrderMutation();
  // 주문 확인으로 넘어갈 때 만들고, 응답을 못 받아 다시 제출할 때는 같은 값을 보냅니다.
  const clientOrderIdRef = useRef<string | null>(null);

  const schema = useMemo(() => createOrderSchema({ side, ...availability }), [side, availability]);
  // 열 때마다 새로 마운트되며 현재가(호가 단위로 맞춤)와 최소 주문 수량으로 시작합니다.
  const { control, handleSubmit, setValue } = useForm<OrderForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      price: (Math.round(currentPrice / tickSize) * tickSize).toLocaleString('ko-KR'),
      quantity: minQuantity.toLocaleString('ko-KR'),
    },
  });
  const [price, quantity] = useWatch({ control, name: ['price', 'quantity'] });
  const amounts = getOrderAmounts(
    side,
    parseOrderNumber(price),
    parseOrderNumber(quantity),
    feeRate,
  );

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardVisible(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardVisible(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  const handleScrollLayout = () => {
    if (isKeyboardVisible) scrollRef.current?.scrollTo({ y: KEYBOARD_SCROLL_OFFSET });
  };

  const handleToastHide = useCallback(() => setToastMessage(null), []);
  // 시트가 화면을 거의 채워 위쪽 공간이 부족하면 상태바 아래에 맞춰 시트 머리 위에 겹쳐 띄웁니다.
  const toastBottom = Math.min(
    sheetHeight + TOAST_GAP,
    containerHeight - top - TOAST_GAP - TOAST_HEIGHT,
  );

  const handleInvalid = (errors: FieldErrors<OrderForm>) =>
    setToastMessage(errors.price?.message ?? errors.quantity?.message ?? null);

  const handleConfirmPress = () =>
    void handleSubmit(() => {
      clientOrderIdRef.current = randomUUID();
      setStep('confirm');
    }, handleInvalid)();

  // 주문 오류는 화면설계서 문구로 Toast에 보여줍니다. (USR-MARKET-02-M04, M07)
  // 2차 보안 설정 계정의 첫 주문이면 서버가 TWO_FACTOR_REQUIRED를 주므로, 그때만 재인증 화면으로 보냅니다.
  const handleSubmitPress = async () => {
    if (isSubmitting || security.isChecking || !clientOrderIdRef.current) return;
    try {
      const order = await createOrder({
        clientOrderId: clientOrderIdRef.current,
        stockId,
        side: side === 'buy' ? 'BUY' : 'SELL',
        price: amounts.price,
        qty: amounts.quantity,
      });
      setSubmittedOrder({
        ...amounts,
        orderedAt: formatOrderedAt(new Date(order.createDate)),
        isFilled: order.status === 'FILLED',
      });
      setStep('complete');
    } catch (error) {
      if (getAuthError(error)?.code === 'TWO_FACTOR_REQUIRED') {
        try {
          await security.requireVerification({ kind: 'order', stockId, side }, onClose, true);
        } catch (verificationError) {
          setToastMessage(getOrderErrorMessage(verificationError));
        }
        return;
      }
      setToastMessage(getOrderErrorMessage(error));
    }
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${sideStyle.label} 주문 닫기`}
          onPress={onClose}
          className="absolute inset-0 bg-motu-black/45"
        />
        {/* 키보드가 열리면 이 영역이 키보드 높이만큼 줄어, 시트와 토스트가 함께 키보드 위로 올라갑니다. */}
        <View
          pointerEvents="box-none"
          className="flex-1 justify-end"
          onLayout={(event) => setContainerHeight(event.nativeEvent.layout.height)}
        >
          <View
            accessibilityViewIsModal
            onLayout={(event) => setSheetHeight(event.nativeEvent.layout.height)}
            className="max-h-[92%] overflow-hidden rounded-t-[20px] bg-white"
          >
            <View className="h-14 flex-row items-center justify-between px-6 pb-1 pt-5">
              <View className="flex-shrink flex-row items-center gap-2">
                <Text
                  accessibilityRole="header"
                  numberOfLines={1}
                  className="flex-shrink font-pretendard-bold text-[17px] leading-[25.5px] text-motu-black"
                >
                  {`${productName} ${sideStyle.label}`}
                </Text>
                {step === 'input' && (
                  <View
                    className={`h-6 w-6 items-center justify-center rounded-full ${sideStyle.bgClassName}`}
                  >
                    <Text className="font-pretendard-bold text-xs leading-[18px] text-white">
                      {sideStyle.badgeLabel}
                    </Text>
                  </View>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="닫기"
                onPress={onClose}
                className="h-8 w-8 items-center justify-center rounded-full active:opacity-60"
              >
                <Image
                  source={require('../../../assets/icons/order/close.svg')}
                  contentFit="contain"
                  className="h-5 w-5"
                  accessible={false}
                />
              </Pressable>
            </View>

            <ScrollView
              ref={scrollRef}
              onLayout={handleScrollLayout}
              className="flex-grow-0"
              contentContainerClassName="px-6 pb-5 pt-3"
              bounces={false}
              overScrollMode="never"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {step === 'input' && (
                <OrderInputStep
                  side={side}
                  currentPrice={currentPrice}
                  changeRate={changeRate}
                  tickSize={tickSize}
                  minQuantity={minQuantity}
                  control={control}
                  setValue={setValue}
                  amounts={amounts}
                />
              )}
              {step === 'confirm' && (
                <OrderConfirmStep
                  side={side}
                  amounts={amounts}
                  availablePoints={availablePoints}
                  sellableQuantity={sellableQuantity}
                />
              )}
              {step === 'complete' && submittedOrder && (
                <OrderCompleteStep side={side} order={submittedOrder} />
              )}
            </ScrollView>

            {/* 하단 안전 영역 높이는 기기마다 달라 style로 더합니다. 키보드가 열리면 키보드가 이 영역을 덮어 뺍니다. */}
            <View
              className="gap-2 border-t border-motu-grey-lighter px-6 pt-[17px]"
              style={{ paddingBottom: BOTTOM_PADDING + (isKeyboardVisible ? 0 : bottom) }}
            >
              {step === 'input' && (
                <Button
                  title={`${sideStyle.label} 주문 확인`}
                  color={sideStyle.buttonColor}
                  onPress={handleConfirmPress}
                />
              )}
              {step === 'confirm' && (
                <>
                  <Button
                    title={`${sideStyle.label} 주문 제출`}
                    color={sideStyle.buttonColor}
                    isLoading={isSubmitting || security.isChecking}
                    onPress={() => void handleSubmitPress()}
                  />
                  <Button title="취소" variant="secondary" onPress={onClose} />
                </>
              )}
              {step === 'complete' && submittedOrder && (
                <>
                  <Button
                    title="주문 내역 보기"
                    variant="secondary"
                    onPress={() => onHistoryPress(submittedOrder.isFilled)}
                  />
                  <Button title="확인" color={sideStyle.buttonColor} onPress={onClose} />
                </>
              )}
            </View>
          </View>

          {/* 시트 높이에 따라 위치가 바뀌어 style로 지정합니다. */}
          <View pointerEvents="none" className="absolute inset-x-0" style={{ bottom: toastBottom }}>
            <Toast message={toastMessage} onHide={handleToastHide} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
