import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Keyboard,
  Platform,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';

// 폼의 절대 위치 대신 현재 입력칸과 키보드의 실제 위치를 비교합니다.
export function useFormKeyboard(scrollRef: RefObject<ScrollView | null>) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const keyboardTop = useRef(Number.POSITIVE_INFINITY);
  const scrollY = useRef(0);
  const frame = useRef<number | null>(null);
  const scrollToInput = useCallback(() => {
    if (Platform.OS === 'web') return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const input = TextInput.State.currentlyFocusedInput();
      const scroll = scrollRef.current;
      if (!input || !scroll || !Number.isFinite(keyboardTop.current)) return;
      input.measureInWindow((_x, y, _width, height) => {
        scroll.getNativeScrollRef()?.measureInWindow((_sx, sy, _sw, sh) => {
          if (TextInput.State.currentlyFocusedInput() !== input || scrollRef.current !== scroll)
            return;
          const bottom = Math.min(sy + sh, keyboardTop.current) - 24;
          const delta = height > bottom - sy - 24 ? y - sy - 24 : y + height - bottom;
          if (delta > 0)
            scroll.scrollTo({ y: Math.max(0, scrollY.current + delta), animated: true });
        });
      });
    });
  }, [scrollRef]);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      scrollToInput();
    });
    const changed = Keyboard.addListener('keyboardDidChangeFrame', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardHeight(event.endCoordinates.height);
      scrollToInput();
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = Number.POSITIVE_INFINITY;
      setKeyboardHeight(0);
    });
    return () => {
      shown.remove();
      changed.remove();
      hidden.remove();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [scrollToInput]);
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = event.nativeEvent.contentOffset.y;
  }, []);
  return { keyboardHeight, scrollToInput, handleScroll };
}
