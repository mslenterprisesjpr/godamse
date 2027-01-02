import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	AssignShopVisitsPayload,
	ListShopVisitsParams,
	UpdateShopVisitStatusPayload,
} from "@/services/visit.service";
import { visitService } from "@/services/visit.service";

export const visitQueryKeys = {
	all: ["visits"] as const,
	list: (params: ListShopVisitsParams) =>
		[...visitQueryKeys.all, "list", params] as const,
	myZone: (employeeId?: string) =>
		[...visitQueryKeys.all, "my-zone", employeeId ?? "self"] as const,
};

export const useMyZoneShops = (employeeId?: string, enabled = true) =>
	useQuery({
		queryKey: visitQueryKeys.myZone(employeeId),
		queryFn: ({ signal }) => visitService.getMyZone(employeeId, signal),
		enabled,
	});

export const useShopVisits = (
	params: ListShopVisitsParams = {},
	enabled = true
) =>
	useQuery({
		queryKey: visitQueryKeys.list(params),
		queryFn: ({ signal }) => visitService.list(params, signal),
		enabled,
	});

export const useAssignShopVisits = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (payload: AssignShopVisitsPayload) =>
			visitService.assign(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: visitQueryKeys.all });
		},
	});
};

export const useUpdateShopVisitStatus = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			id,
			payload,
		}: {
			id: string;
			payload: UpdateShopVisitStatusPayload;
		}) => visitService.updateStatus(id, payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: visitQueryKeys.all });
		},
	});
};

export const useDeleteShopVisit = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => visitService.remove(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: visitQueryKeys.all });
		},
	});
};
