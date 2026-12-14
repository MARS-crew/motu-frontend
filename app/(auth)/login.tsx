import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { LoginHeader } from '@/components/login/LoginHeader';
import { SecuritySetupModal } from '@/components/login/SecuritySetupModal';
import { TextField } from '@/components/TextField';
import { useLoginMutation } from '@/queries/useLoginMutation';
import { loginSchema, type LoginForm } from '@/schemas/authSchema';
import { useLoginFlowStore } from '@/stores/useLoginFlowStore';
import { getLoginFailure } from '@/utils/loginError';
import { getLoginRestriction } from '@/utils/authError';

const LOGIN_UNAVAILABLE_MESSAGE = '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';

export default function LoginScreen() {
  // 개발 환경에서만 Figma의 실패 화면을 API 요청 없이 확인합니다.
  const { preview, returnStockId, returnTo, returnOrderSide } = useLocalSearchParams<{
    preview?: string;
    returnStockId?: string;
    returnOrderSide?: string;
    returnTo?: string;
  }>();
  const isErrorPreview = __DEV__ && preview === 'error';
  const [hasPreviewError, setHasPreviewError] = useState(isErrorPreview);
  const [isSecurityPreviewVisible, setIsSecurityPreviewVisible] = useState(
    __DEV__ && preview === 'security',
  );
  const handleCloseSecurityPreview = () => setIsSecurityPreviewVisible(false);
  const passwordRef = useRef<TextInput>(null);
  const { control, handleSubmit, formState } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: isErrorPreview
      ? { loginId: 'jinwu0613', password: '12345678' }
      : { loginId: '', password: '' },
  });
  const [loginId, password] = useWatch({ control, name: ['loginId', 'password'] });
  const { mutateAsync: login, isPending, error, reset } = useLoginMutation();
  const isSubmittingRef = useRef(false);
  const canSubmit = formState.isValid && Boolean(loginId.trim() && password);
  const failure = getLoginFailure(error);
  // 아이디·비밀번호 오류(401)와 잠금·정지(별도 화면) 외의 실패는 네트워크·서버 문제로 보고 다시 시도하도록 안내합니다.
  const errorMessage = hasPreviewError
    ? '아이디 또는 비밀번호를 확인해 주세요.'
    : (failure?.message ??
      (error && !getLoginRestriction(error) ? LOGIN_UNAVAILABLE_MESSAGE : undefined));
  const failCount = hasPreviewError ? 1 : failure?.failCount;

  const handleLogin = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setHasPreviewError(false);
    try {
      await handleSubmit(async (form) => {
        useLoginFlowStore.getState().setReturnIntent({
          kind: 'login',
          returnTo: returnTo === '/listing-application' ? returnTo : undefined,
          stockId:
            Number.isSafeInteger(Number(returnStockId)) && Number(returnStockId) > 0
              ? Number(returnStockId)
              : undefined,
          side:
            returnOrderSide === 'buy' || returnOrderSide === 'sell' ? returnOrderSide : undefined,
        });
        const { result } = await login(form);
        if (result.verificationRequired) {
          if (result.method === 'SMS')
            router.push({
              pathname: '/two-factor-session',
              params: {
                intent: JSON.stringify(useLoginFlowStore.getState().returnIntent),
              },
            });
          else router.push('/new-device');
        }
        Keyboard.dismiss();
      })();
    } catch (error) {
      const restriction = getLoginRestriction(error);
      if (restriction)
        router.replace({ pathname: '/account-restriction', params: { type: restriction } });
      // 인증 실패는 Mutation 오류 상태로 표시하고 입력값은 유지합니다.
    } finally {
      isSubmittingRef.current = false;
    }
  };
  const handleEdit = () => {
    setHasPreviewError(false);
    if (error) reset();
  };
  const handleBack = () => {
    useLoginFlowStore.getState().reset();
    router.dismissTo('/(tabs)');
  };
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        useLoginFlowStore.getState().reset();
        router.dismissTo('/(tabs)');
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  if (__DEV__ && (preview === 'locked' || preview === 'suspended')) {
    return (
      <Redirect
        href={{
          pathname: '/(auth)/account-restriction',
          params: { type: preview, preview: 'true' },
        }}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-motu-bg">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <LoginHeader onBack={handleBack} />
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow gap-[24px] px-[24px] pb-[32px] pt-[12px]"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-[6px]">
            <Text
              accessibilityRole="header"
              className="font-pretendard-bold text-[24px] leading-[32px] text-motu-text-primary text-no-font-padding"
            >
              로그인
            </Text>
            <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-text-secondary text-no-font-padding">
              모투 계정으로 로그인해 주세요.
            </Text>
          </View>
          <View className="gap-[16px]">
            <Controller
              control={control}
              name="loginId"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <TextField
                  variant="auth"
                  label="아이디"
                  inputRef={ref}
                  value={value}
                  onChangeText={(text) => {
                    handleEdit();
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="username"
                  textContentType="username"
                  placeholder="아이디를 입력해 주세요."
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  editable={!isPending}
                  hasMessageSpace={false}
                  isInvalid={Boolean(formState.errors.loginId)}
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field: { value, onChange, onBlur, ref } }) => (
                <TextField
                  variant="auth"
                  label="비밀번호"
                  inputRef={(input) => {
                    passwordRef.current = input;
                    ref(input);
                  }}
                  value={value}
                  onChangeText={(text) => {
                    handleEdit();
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  secureTextEntry
                  placeholder="비밀번호를 입력해 주세요."
                  returnKeyType="go"
                  onSubmitEditing={() => {
                    if (canSubmit) void handleLogin();
                  }}
                  editable={!isPending}
                  hasMessageSpace={false}
                  isInvalid={Boolean(formState.errors.password)}
                />
              )}
            />
            <View className="-mt-[8px] h-[36px] shrink-0 gap-[4px]">
              {Boolean(
                formState.errors.loginId?.message ||
                formState.errors.password?.message ||
                errorMessage,
              ) && (
                <Text
                  accessibilityLiveRegion="polite"
                  numberOfLines={failCount != null ? 1 : 2}
                  className="font-pretendard-medium text-[12px] leading-[16px] text-motu-btn-red text-no-font-padding"
                >
                  {formState.errors.loginId?.message ||
                    formState.errors.password?.message ||
                    errorMessage}
                </Text>
              )}
              {failCount != null && (
                <Text className="font-pretendard-medium text-[12px] leading-[16px] text-motu-text-tertiary text-no-font-padding">
                  실패 횟수 {failCount}/5회 · {5 - failCount}회 남음
                </Text>
              )}
            </View>
          </View>
          <View className="gap-[16px]">
            <Button
              appearance="auth"
              title="로그인"
              onPress={handleLogin}
              isLoading={isPending}
              disabled={!canSubmit}
            />
            <View className="flex-row items-center justify-center gap-[8px]">
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => router.push('/find-id')}
              >
                <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-text-secondary text-no-font-padding">
                  아이디 찾기
                </Text>
              </Pressable>
              <Text
                accessible={false}
                className="font-pretendard-medium text-[13px] leading-[18px] text-motu-border text-no-font-padding"
              >
                |
              </Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => router.push('/reset-password')}
              >
                <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-text-secondary text-no-font-padding">
                  비밀번호 재설정
                </Text>
              </Pressable>
            </View>
          </View>
          <View className="min-h-px flex-1" />
          <Button
            appearance="auth"
            title="회원가입"
            variant="secondary"
            onPress={() => router.push('/signup')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
      <SecuritySetupModal
        isVisible={isSecurityPreviewVisible}
        onClose={handleCloseSecurityPreview}
        onSetupPress={handleCloseSecurityPreview}
      />
    </SafeAreaView>
  );
}
