import { Text } from '@/components/ui/text';

// an organization ordered this for the patient; until someone pays, either of them can finish it
export function OrderedBy({
  by,
  startedBy,
}: {
  by?: { name: string } | null;
  startedBy?: { name: string } | null;
}) {
  const text = by ? `Ordered and paid for by ${by.name}` : startedBy ? `Started by ${startedBy.name}` : null;
  return text ? (
    <Text className="text-primary text-[13px] font-semibold">{text}</Text>
  ) : null;
}
