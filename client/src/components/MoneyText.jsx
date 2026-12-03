import { useCountUp } from '../hooks/useCountUp';
import { formatINR } from '../utils/format';

export function MoneyText({ amount = 0, countUp = false, className = '' }) {
  const animatedValue = useCountUp(countUp ? Number(amount) || 0 : 0, 400);
  const displayAmount = countUp ? animatedValue : amount;

  return (
    <span className={`tabular-nums font-semibold ${className}`}>
      {formatINR(displayAmount)}
    </span>
  );
}
