import { isValidLatLng } from "@godamse/utils";
import mongoose from "mongoose";

const { Schema } = mongoose;

const validateGeoCoordinates = (val: unknown): boolean => {
	if (!Array.isArray(val) || val.length !== 2) {
		return false;
	}
	const [lng, lat] = val;
	return (
		typeof lat === "number" &&
		typeof lng === "number" &&
		isValidLatLng(lat, lng)
	);
};

export const geoPointSchema = new Schema(
	{
		type: {
			type: String,
			enum: ["Point"],
			required: true,
			default: "Point",
		},
		coordinates: {
			type: [Number],
			required: true,
			validate: {
				validator: validateGeoCoordinates,
				message: "Invalid [longitude, latitude] coordinates",
			},
		},
	},
	{ _id: false }
);
