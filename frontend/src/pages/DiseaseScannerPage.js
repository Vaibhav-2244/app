import { useState } from "react";
import axios from "axios";
import { Upload, AlertCircle, CheckCircle, Loader, Camera } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DiseaseScannerPage = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError("Please select a valid image file");
        return;
      }
      
      setSelectedFile(file);
      setError("");
      setResult(null);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError("Please select an image first");
      return;
    }

    setLoading(true);
    setError("");
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const response = await axios.post(`${API}/disease/identify`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setResult(response.data);
    } catch (err) {
      setError("Failed to analyze image. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreview(null);
    setResult(null);
    setError("");
  };

  return (
    <div className="page-container" data-testid="disease-scanner-page">
      <div className="page-header">
        <h1 className="page-title" data-testid="page-title">Crop Disease Scanner</h1>
        <p className="page-subtitle">Upload a crop image to identify diseases and get treatment recommendations</p>
      </div>

      <div className="weather-grid" style={{ alignItems: 'start' }}>
        {/* Upload Section */}
        <div className="card" data-testid="upload-section">
          <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
            Upload Image
          </h2>
          
          {!preview ? (
            <div 
              style={{
                border: '3px dashed rgba(34, 197, 94, 0.3)',
                borderRadius: '16px',
                padding: '3rem 2rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s',
                background: 'rgba(34, 197, 94, 0.05)'
              }}
              onClick={() => document.getElementById('file-input').click()}
              data-testid="upload-area"
            >
              <Camera size={48} style={{ color: '#22c55e', marginBottom: '1rem' }} />
              <p style={{ fontSize: '1.1rem', fontWeight: 500, color: '#16a34a', marginBottom: '0.5rem' }}>
                Click to upload crop image
              </p>
              <p style={{ fontSize: '0.9rem', color: '#64748b' }}>
                Supports JPG, PNG, JPEG
              </p>
              <input
                id="file-input"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                data-testid="file-input"
              />
            </div>
          ) : (
            <div>
              <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
                <img 
                  src={preview} 
                  alt="Preview" 
                  style={{ width: '100%', borderRadius: '12px', maxHeight: '400px', objectFit: 'cover' }}
                  data-testid="image-preview"
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={handleAnalyze} 
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  data-testid="analyze-btn"
                >
                  {loading ? (
                    <>
                      <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <AlertCircle size={18} />
                      Analyze Image
                    </>
                  )}
                </button>
                <button 
                  onClick={handleReset}
                  className="btn btn-secondary"
                  disabled={loading}
                  data-testid="reset-btn"
                >
                  Reset
                </button>
              </div>
            </div>
          )}

          {error && <div className="error" style={{ marginTop: '1rem' }} data-testid="error-message">{error}</div>}
        </div>

        {/* Results Section */}
        <div className="card" data-testid="results-section" style={{ minHeight: '400px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
            Analysis Results
          </h2>
          
          {loading ? (
            <div className="loading" style={{ flexDirection: 'column', gap: '1rem' }}>
              <div className="spinner"></div>
              <p>Analyzing your crop image...</p>
              <p style={{ fontSize: '0.9rem', color: '#64748b' }}>This may take a few moments</p>
            </div>
          ) : result ? (
            <div data-testid="analysis-result">
              <div style={{ 
                padding: '1.5rem', 
                borderRadius: '12px', 
                background: result.disease_name.toLowerCase().includes('healthy') ? 'rgba(34, 197, 94, 0.1)' : 'rgba(251, 146, 60, 0.1)',
                border: `2px solid ${result.disease_name.toLowerCase().includes('healthy') ? 'rgba(34, 197, 94, 0.3)' : 'rgba(251, 146, 60, 0.3)'}`,
                marginBottom: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  {result.disease_name.toLowerCase().includes('healthy') ? (
                    <CheckCircle size={24} style={{ color: '#16a34a' }} />
                  ) : (
                    <AlertCircle size={24} style={{ color: '#ea580c' }} />
                  )}
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700, color: result.disease_name.toLowerCase().includes('healthy') ? '#16a34a' : '#ea580c' }} data-testid="disease-name">
                    {result.disease_name}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.95rem', color: '#64748b' }}>
                  <span><strong>Crop:</strong> {result.crop_type}</span>
                  <span><strong>Confidence:</strong> {result.confidence}</span>
                </div>
              </div>

              {result.symptoms && result.symptoms.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Symptoms Detected:</h4>
                  <ul style={{ paddingLeft: '1.5rem', color: '#64748b', lineHeight: '1.8' }}>
                    {result.symptoms.map((symptom, index) => (
                      <li key={index} style={{ marginBottom: '0.5rem' }}>{symptom}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.treatment && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Treatment:</h4>
                  <p style={{ color: '#64748b', lineHeight: '1.7' }}>{result.treatment}</p>
                </div>
              )}

              {result.prevention && (
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Prevention:</h4>
                  <p style={{ color: '#64748b', lineHeight: '1.7' }}>{result.prevention}</p>
                </div>
              )}
            </div>
          ) : (
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              height: '300px',
              color: '#94a3b8',
              textAlign: 'center'
            }}>
              <Upload size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
              <p style={{ fontSize: '1.1rem' }}>Upload an image to see analysis results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiseaseScannerPage;
