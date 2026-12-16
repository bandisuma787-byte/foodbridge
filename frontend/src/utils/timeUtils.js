export function formatTimeRemaining(expiryDateStr) {
  if (!expiryDateStr) return null;
  const target = new Date(expiryDateStr).getTime();
  if (Number.isNaN(target)) return null;
  const diffMs = target - Date.now();
  if (diffMs <= 0) {
    return { text: 'Expired', urgent: true, expired: true };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return {
      text: `${days}d ${remHours}h left`,
      urgent: false,
      expired: false,
    };
  }
  if (hours > 0) {
    return {
      text: `${hours}h ${mins}m left`,
      urgent: hours < 4,
      expired: false,
    };
  }
  return {
    text: `${mins}m left`,
    urgent: true,
    expired: false,
  };
}
