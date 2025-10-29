import { useState, useEffect } from "react";
import axios from "axios";
import { History, AlertCircle, Calendar, Leaf } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/disease/history`);
      setHistory(response.data);
    } catch (err) {
      setError("Failed to load history");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecordDetail = async (id) => {
    try {
      const response = await axios.get(`${API}/disease/detail/${id}`);
      setSelectedRecord(response.data);
    } catch (err) {
      console.error("Failed to load record details", err);
    }
  };

  return (
    <div className="page-container" data-testid="history-page">
      <div className="page-header">
        <h1 className="page-title" data-testid="page-title">Scan History</h1>
        <p className="page-subtitle">View your previous crop disease identifications</p>
      </div>

      {loading ? (
        <div className="loading" data-testid="loading-indicator">
          <div className="spinner"></div>
          Loading history...
        </div>
      ) : error ? (
        <div className="error" data-testid="error-message">{error}</div>
      ) : history.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <History size={64} style={{ color: '#94a3b8', marginBottom: '1rem', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#64748b', marginBottom: '0.5rem' }}>
            No History Yet
          </h3>
          <p style={{ color: '#94a3b8' }}>Start scanning crops to build your history</p>
        </div>
      ) : (
        <div className="weather-grid" style={{ alignItems: 'start' }}>
          {/* History List */}
          <div className="card" data-testid="history-list">
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Recent Scans ({history.length})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {history.map((record) => (
                <div
                  key={record.id}
                  onClick={() => fetchRecordDetail(record.id)}
                  data-testid={`history-record-${record.id}`}
                  style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    border: '2px solid rgba(34, 197, 94, 0.2)',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    background: selectedRecord?.id === record.id ? 'rgba(34, 197, 94, 0.1)' : 'transparent'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedRecord?.id !== record.id) {
                      e.currentTarget.style.background = 'rgba(34, 197, 94, 0.05)';
                      e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.3)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedRecord?.id !== record.id) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.2)';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'start', gap: '1rem' }}>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Leaf size={24} style={{ color: 'white' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.25rem' }}>
                        {record.disease_name}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: '#64748b' }}>
                        <span>{record.crop_type}</span>
                        <span>•</span>
                        <span>{new Date(record.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <AlertCircle size={20} style={{ color: '#94a3b8', flexShrink: 0 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detail View */}
          <div className="card" data-testid="detail-view" style={{ minHeight: '400px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Details
            </h2>
            
            {selectedRecord ? (
              <div data-testid="selected-record">
                <div style={{ 
                  padding: '1.5rem', 
                  borderRadius: '12px', 
                  background: selectedRecord.disease_name.toLowerCase().includes('healthy') ? 'rgba(34, 197, 94, 0.1)' : 'rgba(251, 146, 60, 0.1)',
                  border: `2px solid ${selectedRecord.disease_name.toLowerCase().includes('healthy') ? 'rgba(34, 197, 94, 0.3)' : 'rgba(251, 146, 60, 0.3)'}`,
                  marginBottom: '1.5rem'
                }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                    {selectedRecord.disease_name}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.95rem', color: '#64748b' }}>
                    <div><strong>Crop Type:</strong> {selectedRecord.crop_type}</div>
                    <div><strong>Confidence:</strong> {selectedRecord.confidence}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={16} />
                      <span>{new Date(selectedRecord.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {selectedRecord.symptoms && selectedRecord.symptoms.length > 0 && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Symptoms:</h4>
                    <ul style={{ paddingLeft: '1.5rem', color: '#64748b', lineHeight: '1.8' }}>
                      {selectedRecord.symptoms.map((symptom, index) => (
                        <li key={index} style={{ marginBottom: '0.5rem' }}>{symptom}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedRecord.treatment && (
                  <div style={{ marginBottom: '1.5rem' }}>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Treatment:</h4>
                    <p style={{ color: '#64748b', lineHeight: '1.7' }}>{selectedRecord.treatment}</p>
                  </div>
                )}

                {selectedRecord.prevention && (
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.75rem', color: '#16a34a' }}>Prevention:</h4>
                    <p style={{ color: '#64748b', lineHeight: '1.7' }}>{selectedRecord.prevention}</p>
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
                <AlertCircle size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1.1rem' }}>Select a record to view details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
