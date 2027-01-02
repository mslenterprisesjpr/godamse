import WarehouseBeatsView from "@/components/warehouse/warehouse-beats-view";

type WarehouseBeatsPageProps = {
	params: Promise<{ warehouseId: string }>;
};

export default async function WarehouseBeatsPage({
	params,
}: WarehouseBeatsPageProps) {
	const { warehouseId } = await params;
	return <WarehouseBeatsView warehouseId={warehouseId} />;
}
