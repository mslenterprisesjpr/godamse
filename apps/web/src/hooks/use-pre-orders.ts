import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	CreatePreOrderPayload,
	ListPreOrdersParams,
} from "@/services/pre-order.service";
import { preOrderService } from "@/services/pre-order.service";

export const preOrderQueryKeys = {
	all: ["pre-orders"] as const,
	list: (params: ListPreOrdersParams) =>
		[...preOrderQueryKeys.all, "list", params] as const,
	demand: (params: { expectedDeliveryDate: string; warehouseId: string }) =>
		[...preOrderQueryKeys.all, "demand", params] as const,
};

export const usePreOrders = (
	params: ListPreOrdersParams = {},
	enabled = true
) =>
	useQuery({
		queryKey: preOrderQueryKeys.list(params),
		queryFn: ({ signal }) => preOrderService.list(params, signal),
		enabled,
	});

export const usePreOrderDemand = (
	params: { expectedDeliveryDate: string; warehouseId: string },
	enabled = true
) =>
	useQuery({
		queryKey: preOrderQueryKeys.demand(params),
		queryFn: ({ signal }) => preOrderService.getDemandSummary(params, signal),
		enabled: Boolean(params.warehouseId) && enabled,
	});

export const useCreatePreOrder = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (payload: CreatePreOrderPayload) =>
			preOrderService.create(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: preOrderQueryKeys.all });
		},
	});
};

export const useAssignPreOrderDriver = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (payload: {
			deliveryEmployeeId: string | null;
			preOrderIds: string[];
		}) => preOrderService.assignDriver(payload),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: preOrderQueryKeys.all });
		},
	});
};

export const useCancelPreOrder = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
			preOrderService.cancel(id, reason),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: preOrderQueryKeys.all });
		},
	});
};
