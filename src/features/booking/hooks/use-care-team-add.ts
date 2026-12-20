import { useAddToCareTeam, useDashboard } from '@/api/home';
import { messageOf } from '@/features/orders/actions';
import { drName } from '@/features/home/utils';
import { toast } from '@/lib/toast';

// Whether a doctor is already on the patient's care team, and a way to add them.
export function useCareTeamAdd() {
  const dashboard = useDashboard();
  const add = useAddToCareTeam();
  const ids = new Set((dashboard.data?.careTeam ?? []).map((member) => member.doctorUserId));
  return {
    ready: dashboard.isSuccess,
    isAdded: (doctorUserId: string) => ids.has(doctorUserId),
    isAdding: (doctorUserId: string) => add.isPending && add.variables === doctorUserId,
    add: (doctor: { userId: string; name: string }) =>
      add.mutate(doctor.userId, {
        onSuccess: () => toast.success(`${drName(doctor.name)} added to your care team`),
        onError: (error) => toast.error(messageOf(error, "Couldn't add the doctor. Please try again.")),
      }),
  };
}
