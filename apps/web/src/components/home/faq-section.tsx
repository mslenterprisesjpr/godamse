"use client";

import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@godamse/ui/components/accordion";

const FAQ_ITEMS = [
	{
		value: "fifo-rates",
		question: "How does FIFO work when purchase rates change?",
		answer:
			"Each supply creates its own purchase batch with its exact unit cost and timestamp. Dispatches and transfers always deduct the oldest remaining batch first, and unsold stock returned at shift close goes right back into its original batch so your cost order stays intact.",
	},
	{
		value: "gst-pricing",
		question: "Are selling prices GST-inclusive or exclusive?",
		answer:
			"Selling prices are GST-inclusive and editable per shop right on the bill. GodamSe automatically calculates reverse taxable value, CGST, and SGST in integer paise so there are no rounding errors on invoices or profit reports.",
	},
	{
		value: "transfers-pnl",
		question: "Do inter-warehouse stock transfers affect profit or revenue?",
		answer:
			"Never. Transfers move stock from Warehouse A to Warehouse B at the exact original FIFO cost and purchase date, tracking internal payment dues separately without touching sales revenue, GST, or P&L.",
	},
	{
		value: "worker-transfer",
		question: "What happens when a worker transfers between warehouses?",
		answer:
			"Transfer is blocked only if the worker still has an open bucket (unsold crates) or pending cash/UPI hand settlement. Market udhar never blocks a transfer — shops can be reassigned cleanly, and the old warehouse keeps the worker's full history under Past / Transferred.",
	},
	{
		value: "non-login-workers",
		question: "Does every field worker need an app login?",
		answer:
			"No. Employees can be created with or without a linked login account. Workers without a login can still be dispatched morning buckets, billed by a manager, tracked on routes, and settled at night.",
	},
	{
		value: "whatsapp-invoices",
		question: "How are WhatsApp bills and PDF invoices shared?",
		answer:
			"Every finalized bill generates a sequential bill number and an unguessable public invoice link (/i/token). Open it on any phone to print or save as PDF, or tap Share on WhatsApp with the formatted bill summary ready to send.",
	},
];

export function FaqSection() {
	return (
		<Accordion className="bg-card mx-auto max-w-3xl">
			{FAQ_ITEMS.map((item) => (
				<AccordionItem key={item.value} value={item.value}>
					<AccordionTrigger className="px-5 py-4 text-sm sm:text-base">
						{item.question}
					</AccordionTrigger>
					<AccordionContent className="text-muted-foreground px-5 text-sm leading-relaxed">
						{item.answer}
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
}
