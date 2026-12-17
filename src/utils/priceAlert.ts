import type { PriceAlertItem } from '@/types/priceAlert';

// 서버는 한 상품에 알림을 여러 개 둘 수 있지만, 화면설계서는 상품당 하나를 설정·수정·해제합니다.
// 켜져 있는 알림 중 가장 최근에 등록한 것을 쓰고, 없으면 가장 최근에 울린 알림을 다시 켤 수 있게 합니다.
export const getProductPriceAlert = (alerts: PriceAlertItem[]): PriceAlertItem | null => {
  const activeAlert = alerts.find((alert) => alert.isActive);
  if (activeAlert) return activeAlert;

  return alerts.reduce<PriceAlertItem | null>((latest, alert) => {
    if (!alert.triggeredDate) return latest;
    if (!latest?.triggeredDate) return alert;
    return Date.parse(alert.triggeredDate) > Date.parse(latest.triggeredDate) ? alert : latest;
  }, null);
};

// 저장할 때 수정할 알림의 ID입니다. null이면 새로 설정합니다.
// 서버는 울린 알림까지 포함해 같은 가격을 하나만 허용하므로, 입력한 가격으로 이미 울린 알림이 있으면 그 알림을 다시 켭니다.
export const getPriceAlertIdToSave = (alerts: PriceAlertItem[], targetPrice: number) => {
  const productAlert = getProductPriceAlert(alerts);
  if (!productAlert) return null;
  if (productAlert.isActive) return productAlert.alertId;

  const samePriceAlert = alerts.find((alert) => alert.targetPrice === targetPrice);
  return (samePriceAlert ?? productAlert).alertId;
};
