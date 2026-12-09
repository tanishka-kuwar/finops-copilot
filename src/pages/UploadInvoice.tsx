
import { useState, type ChangeEvent } from "react";

import {
  Upload,
  FileText,
  Image,
  X,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import {
  uploadInvoice,
  type InvoiceData,
} from "../services/invoiceService";

function UploadInvoice() {

  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);

  const [invoiceData, setInvoiceData] =
    useState<InvoiceData | null>(null);

  const handleFileChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {

    const file = event.target.files?.[0];

    setError("");
    setMessage("");
    setInvoiceData(null);

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null);
      setError("Please select a PDF, JPG or PNG file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      setError("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  const handleRemoveFile = () => {

    setSelectedFile(null);
    setError("");
    setMessage("");
    setInvoiceData(null);

    const input = document.getElementById(
      "invoice-file"
    ) as HTMLInputElement;

    if (input) input.value = "";
  };

  // Connect React frontend to FastAPI OCR
  const handleProcessInvoice = async () => {

    if (!selectedFile) {
      setError("Please select an invoice first.");
      return;
    }

    setIsProcessing(true);
    setError("");
    setMessage("");
    setInvoiceData(null);

    try {

      const response = await uploadInvoice(selectedFile);

      if (response.success) {

        setInvoiceData(response.data);

        setMessage(
          "Invoice processed successfully! Please review the extracted details."
        );

      } else {

        setError("Invoice processing was unsuccessful.");

      }

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while processing the invoice."
      );

    } finally {

      setIsProcessing(false);

    }
  };

  const displayValue = (value: string | number | null) => {
    return value !== null && value !== undefined && value !== ""
      ? String(value)
      : "Not detected";
  };

  const formatAmount = (value: number | null) => {
    if (value === null || value === undefined) {
      return "Not detected";
    }

    return `${invoiceData?.currency || ""} ${value.toFixed(2)}`;
  };

  return (
    <div className="upload-page">

      {/* Page Heading */}

      <div className="page-heading">
        <div>
          <h1>Upload Invoice</h1>
          <p>
            Upload an invoice to extract and verify its details.
          </p>
        </div>
      </div>

      {/* Upload Card */}

      <div className="upload-card">

        <div className="upload-icon">
          <Upload size={30} />
        </div>

        <h2>Upload your invoice</h2>

        <p className="upload-description">
          Select an invoice document from your computer.
        </p>

        <label htmlFor="invoice-file" className="drop-area">

          <Upload size={35} />

          <h3>Click to browse files</h3>

          <p>Choose your invoice from your computer</p>

          <span>PDF, JPG or PNG - Maximum size 10 MB</span>

          <input
            id="invoice-file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            hidden
            disabled={isProcessing}
          />

        </label>

        {/* Selected File */}

        {selectedFile && (

          <div className="selected-file">

            <div className="file-info">

              {selectedFile.type === "application/pdf" ? (
                <FileText size={25} />
              ) : (
                <Image size={25} />
              )}

              <div>
                <strong>{selectedFile.name}</strong>

                <span>
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>

            </div>

            <button
              className="remove-file-btn"
              onClick={handleRemoveFile}
              disabled={isProcessing}
              aria-label="Remove selected file"
            >
              <X size={19} />
            </button>

          </div>

        )}

        {/* Error Message */}

        {error && (

          <div className="upload-message error-message">
            <AlertCircle size={18} />
            {error}
          </div>

        )}

        {/* Success Message */}

        {message && (

          <div className="upload-message success-message">
            <CheckCircle size={18} />
            {message}
          </div>

        )}

        {/* Process Button */}

        <button
          className="process-btn"
          onClick={handleProcessInvoice}
          disabled={!selectedFile || isProcessing}
        >

          {isProcessing ? (
            <>
              <LoaderCircle size={18} className="spin-icon" />
              Processing Invoice...
            </>
          ) : (
            "Process Invoice"
          )}

        </button>

        <p className="security-note">
          <CheckCircle size={14} />
          Your invoice will be processed securely.
        </p>

      </div>

      {/* Extracted Invoice Details */}

      {invoiceData && (

        <div className="invoice-review">

          <div className="review-heading">

            <div>
              <h2>Invoice Review</h2>
              <p>Verify the information extracted by OCR.</p>
            </div>

            <span className="review-status">
              <CheckCircle size={15} />
              OCR Completed
            </span>

          </div>

          {/* Invoice Information */}

          <div className="review-grid">

            <div className="review-field">
              <label>Invoice Number</label>
              <strong>
                {displayValue(invoiceData.invoice_number)}
              </strong>
            </div>

            <div className="review-field">
              <label>Vendor Name</label>
              <strong>
                {displayValue(invoiceData.vendor_name)}
              </strong>
            </div>

            <div className="review-field">
              <label>Invoice Date</label>
              <strong>
                {displayValue(invoiceData.invoice_date)}
              </strong>
            </div>

            <div className="review-field">
              <label>Due Date</label>
              <strong>
                {displayValue(invoiceData.due_date)}
              </strong>
            </div>

          </div>

          {/* Amount Information */}

          <h3 className="review-section-title">
            Financial Summary
          </h3>

          <div className="amount-grid">

            <div className="amount-card">
              <span>Subtotal</span>
              <strong>{formatAmount(invoiceData.subtotal)}</strong>
            </div>

            <div className="amount-card">
              <span>Tax Amount</span>
              <strong>{formatAmount(invoiceData.tax_amount)}</strong>
            </div>

            <div className="amount-card total-amount">
              <span>Total Amount</span>
              <strong>{formatAmount(invoiceData.total_amount)}</strong>
            </div>

          </div>

          {/* Invoice Items */}

          <h3 className="review-section-title">
            Invoice Items
          </h3>

          {invoiceData.items && invoiceData.items.length > 0 ? (

            <div className="table-wrapper">

              <table className="review-table">

                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>

                  {invoiceData.items.map((item, index) => (

                    <tr key={index}>

                      <td>{item.description}</td>

                      <td>
                        {displayValue(item.quantity)}
                      </td>

                      <td>
                        {formatAmount(item.unit_price)}
                      </td>

                      <td>
                        {formatAmount(item.total)}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <p className="no-items">
              No invoice items were detected.
            </p>

          )}

        </div>

      )}

    </div>
  );
}

export default UploadInvoice;
