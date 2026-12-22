// Change these two lines to rename or re-time invoices.
export const INVOICE_PREFIX = "ZD";
export const DEFAULT_DUE_DAYS = 0;
export const SUPPORT_DAYS = 30;


export type InvoiceDisplayStatus = "DRAFT" | "DUE" | "OVERDUE" | "PAID" | "VOID";

export function invoiceDisplayStatus(status: string, dueDate: Date | null): InvoiceDisplayStatus {
  if (status === "PAID") return "PAID";
  if (status === "VOID") return "VOID";
  if (status === "DRAFT") return "DRAFT";
  if (status === "OVERDUE") return "OVERDUE";
  if (dueDate && dueDate < new Date()) return "OVERDUE";
  return "DUE";
}