import { Sequence } from "../models/Sequence.js";

const nextSequence = async (key) => {
  const sequence = await Sequence.findOneAndUpdate(
    { _id: key },
    { $inc: { value: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return sequence.value;
};

export const generateStudentCode = async (date = new Date()) => {
  const year = date.getFullYear();
  const value = await nextSequence(`student:${year}`);
  return `FF-${year}-${String(value).padStart(4, "0")}`;
};

export const generateReceiptNumber = async (date = new Date()) => {
  const day = date.toISOString().slice(0, 10).replaceAll("-", "");
  const value = await nextSequence(`receipt:${day}`);
  return `TXN-${day}-${String(value).padStart(4, "0")}`;
};
