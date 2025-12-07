import { useState } from "react";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist/build/pdf";

// Configure PDF Worker
GlobalWorkerOptions.workerSrc =
  `//cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.js`;

function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("standard");

  // ---------------------- FILE UPLOAD HANDLER ----------------------
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    setText("Extracting text from file...");

    // ---- TXT Upload ----
    if (ext === "txt") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const cleaned = e.target.result.replace(/^\uFEFF/, ""); // Fix BOM
        setText(cleaned.trim());
      };
      reader.readAsText(file);
      return;
    }

    // ---- PDF Upload ----
    if (ext === "pdf") {
      try {
        const loadingTask = getDocument(URL.createObjectURL(file));
        const pdf = await loadingTask.promise;

        let extracted = "";

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          extracted += content.items.map((item) => item.str).join(" ") + "\n";
        }

        setText(extracted.trim());
      } catch (error) {
        console.error("PDF extract error:", error);
        alert("Failed to read PDF.");
      }
      return;
    }

    alert("Unsupported file type. Please upload PDF or TXT.");
  };

  // ---------------------- PROMPT BUILDER ----------------------
  const generatePrompt = (notes, mode) => {
    switch (mode) {
      case "quick":
        return `Summarize this content in 2–3 lines:\n${notes}`;

      case "exam":
        return `Convert these notes into crisp, exam-ready bullet points:\n${notes}`;

      default:
        return `
Summarize the following content into:
1. Short Summary
2. Key Points
3. Exam-Mode Bullet Summary (very crisp)

Content:
${notes}
        `;
    }
  };

  // ---------------------- SUMMARIZE ----------------------
  const summarize = async () => {
    if (!text.trim() || text.length < 3) {
      alert("Please upload a file or paste your notes first.");
      return;
    }

    setLoading(true);
    setResult("");

    const response = await fetch("http://localhost:5000/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: generatePrompt(text, mode),
      }),
    });

    const data = await response.json();
    setResult(data.output);
    setLoading(false);
  };

  // ---------------------- COPY ----------------------
  const copyOutput = () => {
    navigator.clipboard.writeText(result);
    alert("Copied!");
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>AI Notes Summarizer</h2>
        <p style={styles.sub}>Upload PDF/TXT or paste notes below</p>

        {/* Mode Selector */}
        <div style={styles.modeContainer}>
          {["quick", "standard", "exam"].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={mode === m ? styles.modeActive : styles.mode}
            >
              {m === "quick" && "Quick"}
              {m === "standard" && "Standard"}
              {m === "exam" && "Exam Mode"}
            </button>
          ))}
        </div>

        {/* File Upload */}
        <input
          type="file"
          accept=".pdf, .txt"
          style={styles.fileInput}
          onChange={handleFileUpload}
        />

        {/* Textarea */}
        <textarea
          style={styles.textarea}
          placeholder="Paste your notes here..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        {/* Summarize Button */}
        <button style={styles.button} onClick={summarize} disabled={loading}>
          {loading ? "Summarizing..." : "Generate Summary"}
        </button>

        {/* Output Box */}
        {result && (
          <div style={styles.outputBox}>
            <pre style={styles.output}>{result}</pre>

            <div style={styles.actionRow}>
              <button style={styles.copyBtn} onClick={copyOutput}>
                Copy
              </button>
              <button style={styles.clearBtn} onClick={() => setResult("")}>
                Clear
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------- STYLES ----------------------
const styles = {
  page: {
    background: "linear-gradient(135deg,#c3d9ff,#e8eaff,#ffffff)",
    minHeight: "100vh",
    padding: "40px",
    display: "flex",
    justifyContent: "center",
  },
  card: {
    width: "700px",
    padding: "32px",
    background: "rgba(255,255,255,0.75)",
    backdropFilter: "blur(12px)",
    borderRadius: "20px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.15)",
  },
  title: {
    textAlign: "center",
    fontSize: "28px",
    fontWeight: "700",
    marginBottom: "10px",
  },
  sub: {
    textAlign: "center",
    opacity: 0.7,
    marginBottom: "20px",
  },
  modeContainer: {
    display: "flex",
    justifyContent: "center",
    gap: "10px",
    marginBottom: "15px",
  },
  mode: {
    padding: "10px 16px",
    background: "#dce2ff",
    borderRadius: "10px",
    border: "none",
    cursor: "pointer",
  },
  modeActive: {
    padding: "10px 16px",
    background: "linear-gradient(90deg,#4b7cff,#6f4bff)",
    color: "white",
    borderRadius: "10px",
    border: "none",
    cursor: "pointer",
  },
  fileInput: {
    width: "100%",
    marginBottom: "15px",
  },
  textarea: {
    width: "100%",
    height: "170px",
    padding: "16px",
    borderRadius: "14px",
    border: "1px solid #bbb",
    resize: "none",
    fontSize: "15px",
    marginBottom: "20px",
  },
  button: {
    width: "100%",
    padding: "16px",
    background: "linear-gradient(90deg,#4b7cff,#6f4bff)",
    fontSize: "18px",
    color: "white",
    borderRadius: "12px",
    border: "none",
    cursor: "pointer",
    marginBottom: "20px",
  },
  outputBox: {
    padding: "20px",
    borderRadius: "12px",
    borderLeft: "5px solid #4b7cff",
    background: "rgba(240,244,255,0.8)",
  },
  output: {
    whiteSpace: "pre-wrap",
    fontSize: "15px",
  },
  actionRow: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "10px",
  },
  copyBtn: {
    padding: "8px 14px",
    background: "#4b7cff",
    color: "white",
    border: "none",
    borderRadius: "6px",
  },
  clearBtn: {
    padding: "8px 14px",
    background: "#ddd",
    borderRadius: "6px",
    border: "none",
  },
};

export default App;
