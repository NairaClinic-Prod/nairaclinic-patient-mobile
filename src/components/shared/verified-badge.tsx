import { useColor } from '@/hooks/use-color';
import { BadgeCheck } from 'lucide-react-native';

// the filled check mark next to a verified doctor's name, same as the website
export function VerifiedBadge({ size = 20 }: { size?: number }) {
  const color = useColor();
  return (
    <BadgeCheck
      size={size}
      color={color.card}
      fill={color.primary}
      accessibilityLabel="Verified"
    />
  );
}
