import PreOrdersView from "@/components/owner/pre-orders/pre-orders-view";

export default async function WarehousePreOrdersPage({
	params,
}: {
	params: Promise<{ warehouseId: string }>;
}) {
	const { warehouseId } = await params;
	return <PreOrdersView lockedWarehouseId={warehouseId} />;
}
