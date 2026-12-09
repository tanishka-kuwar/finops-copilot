
const API_URL = "http://127.0.0.1:8000";

export interface InvoiceItem {
  description: string;
  quantity: number | null;
  unit_price: number | null;
  total: number | null;
}

export interface InvoiceData {
  invoice_number: string | null;
  vendor_name: string | null;
  invoice_date: string | null;
  due_date: string | null;
  subtotal: number | null;
  tax_amount: number | null;
  total_amount: number | null;
  currency: string | null;
  items: InvoiceItem[];
}

interface UploadResponse {
  success: boolean;
  message: string;
  data: InvoiceData;
}

export async function uploadInvoice(
  file: File
): Promise<UploadResponse> {

  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_URL}/api/v1/invoices/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || "Invoice processing failed."
    );
  }

  return result;
}
