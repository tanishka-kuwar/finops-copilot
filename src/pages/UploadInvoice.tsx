
import { useState } from "react";
import {
  Upload,
  FileText,
  Image,
  X,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

function UploadInvoice() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    setError("");
    setMessage("");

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

    const input = document.getElementById(
      "invoice-file"
    ) as HTMLInputElement;

    if (input) input.value = "";
  };

  const handleProcessInvoice = () => {
    if (!selectedFile) {
      setError("Please select an invoice first.");
      return;
    }

    setMessage(
      "File selected successfully! OCR backend integration is coming next."
    );
  };

  return (
    <div className="upload-page">

      {/* Heading */}
      <div className="page-heading">
        <div>
          <h1>Upload Invoice</h1>
          <p>Upload an invoice to extract and verify its details.</p>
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

          <span>PDF, JPG or PNG · Maximum size 10 MB</span>

          <input
            id="invoice-file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            hidden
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

        <button
          className="process-btn"
          onClick={handleProcessInvoice}
          disabled={!selectedFile}
        >
          Process Invoice
        </button>

        <p className="security-note">
          <CheckCircle size={14} />
          Your invoice will be processed securely.
        </p>

      </div>
    </div>
  );
}

export default UploadInvoice;
