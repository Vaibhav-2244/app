import { useState, useEffect } from "react";
import axios from "axios";
import { Search, Leaf, Droplets, ThermometerSun, Wind, Beaker } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CropGuidePage = () => {
  const [crops, setCrops] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [cropInfo, setCropInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showRecommendation, setShowRecommendation] = useState(false);
  const [recommendForm, setRecommendForm] = useState({
    nitrogen: "",
    phosphorus: "",
    potassium: "",
    temperature: "",
    humidity: "",
    ph: "",
    rainfall: ""
  });
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    fetchCropsList();
  }, []);

  const fetchCropsList = async () => {
    try {
      const response = await axios.get(`${API}/crops/list`);
      setCrops(response.data.crops);
    } catch (err) {
      console.error("Error fetching crops:", err);
    }
  };

  const fetchCropInfo = async (cropName) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/crops/info/${cropName}`);
      setCropInfo(response.data);
      setSelectedCrop(cropName);
    } catch (err) {
      console.error("Error fetching crop info:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecommendation = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {};
      if (recommendForm.nitrogen) payload.nitrogen = parseFloat(recommendForm.nitrogen);
      if (recommendForm.phosphorus) payload.phosphorus = parseFloat(recommendForm.phosphorus);
      if (recommendForm.potassium) payload.potassium = parseFloat(recommendForm.potassium);
      if (recommendForm.temperature) payload.temperature = parseFloat(recommendForm.temperature);
      if (recommendForm.humidity) payload.humidity = parseFloat(recommendForm.humidity);
      if (recommendForm.ph) payload.ph = parseFloat(recommendForm.ph);
      if (recommendForm.rainfall) payload.rainfall = parseFloat(recommendForm.rainfall);

      const response = await axios.post(`${API}/crops/recommend`, payload);
      setRecommendations(response.data.recommendations);
    } catch (err) {
      console.error("Error getting recommendations:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCrops = crops.filter(crop => 
    crop.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container" data-testid="crop-guide-page">
      <div className="page-header">
        <h1 className="page-title" data-testid="page-title">Crop Growing Guide</h1>
        <p className="page-subtitle">Learn optimal growing conditions and get crop recommendations</p>
      </div>

      {/* Toggle Buttons */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button
          onClick={() => setShowRecommendation(false)}
          className={`btn ${!showRecommendation ? 'btn-primary' : 'btn-secondary'}`}
          data-testid="crop-info-tab"
        >
          <Leaf size={18} />
          Crop Information
        </button>
        <button
          onClick={() => setShowRecommendation(true)}
          className={`btn ${showRecommendation ? 'btn-primary' : 'btn-secondary'}`}
          data-testid="crop-recommend-tab"
        >
          <Beaker size={18} />
          Get Recommendations
        </button>
      </div>

      {!showRecommendation ? (
        /* Crop Information View */
        <div className="weather-grid" style={{ alignItems: 'start' }}>
          {/* Crops List */}
          <div className="card" data-testid="crops-list">
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Available Crops ({crops.length})
            </h2>
            
            <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
              <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search crops..."
                data-testid="crop-search-input"
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 3rem',
                  borderRadius: '12px',
                  border: '2px solid rgba(34, 197, 94, 0.2)',
                  fontSize: '0.95rem',
                  fontFamily: 'Inter, sans-serif',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '500px', overflowY: 'auto' }}>
              {filteredCrops.map((crop) => (
                <div
                  key={crop}
                  onClick={() => fetchCropInfo(crop)}
                  data-testid={`crop-item-${crop}`}
                  style={{
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '2px solid rgba(34, 197, 94, 0.2)',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    background: selectedCrop === crop ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
                    textTransform: 'capitalize',
                    fontWeight: selectedCrop === crop ? 600 : 400,
                    color: selectedCrop === crop ? '#16a34a' : '#64748b'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedCrop !== crop) {
                      e.currentTarget.style.background = 'rgba(34, 197, 94, 0.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedCrop !== crop) {
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  <Leaf size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  {crop}
                </div>
              ))}
            </div>
          </div>

          {/* Crop Details */}
          <div className="card" data-testid="crop-details" style={{ minHeight: '500px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Growing Conditions
            </h2>

            {loading ? (
              <div className="loading">
                <div className="spinner"></div>
                Loading crop information...
              </div>
            ) : cropInfo ? (
              <div data-testid="crop-info-display">
                <div style={{
                  padding: '1.5rem',
                  borderRadius: '12px',
                  background: 'rgba(34, 197, 94, 0.1)',
                  border: '2px solid rgba(34, 197, 94, 0.3)',
                  marginBottom: '2rem'
                }}>
                  <h3 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#16a34a', textTransform: 'capitalize', marginBottom: '0.5rem' }}>
                    {cropInfo.crop}
                  </h3>
                  <p style={{ color: '#64748b', fontSize: '0.95rem' }}>Optimal growing conditions and nutrient requirements</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                  <div style={{ padding: '1.25rem', borderRadius: '12px', background: 'rgba(234, 179, 8, 0.1)', border: '2px solid rgba(234, 179, 8, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      <div style={{ fontSize: '1.5rem' }}>🟡</div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: '#854d0e' }}>Nitrogen (N)</h4>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#854d0e' }}>{cropInfo.nitrogen_n}</div>
                    <div style={{ fontSize: '0.85rem', color: '#78716c', marginTop: '0.25rem' }}>Range: {cropInfo.ideal_ranges.nitrogen}</div>
                  </div>

                  <div style={{ padding: '1.25rem', borderRadius: '12px', background: 'rgba(249, 115, 22, 0.1)', border: '2px solid rgba(249, 115, 22, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      <div style={{ fontSize: '1.5rem' }}>🟠</div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: '#9a3412' }}>Phosphorus (P)</h4>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#9a3412' }}>{cropInfo.phosphorus_p}</div>
                    <div style={{ fontSize: '0.85rem', color: '#78716c', marginTop: '0.25rem' }}>Range: {cropInfo.ideal_ranges.phosphorus}</div>
                  </div>

                  <div style={{ padding: '1.25rem', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.1)', border: '2px solid rgba(168, 85, 247, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      <div style={{ fontSize: '1.5rem' }}>🟣</div>
                      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: '#6b21a8' }}>Potassium (K)</h4>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#6b21a8' }}>{cropInfo.potassium_k}</div>
                    <div style={{ fontSize: '0.85rem', color: '#78716c', marginTop: '0.25rem' }}>Range: {cropInfo.ideal_ranges.potassium}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
                  <div style={{ padding: '1rem', borderRadius: '12px', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#16a34a' }}>
                      <ThermometerSun size={20} />
                      <span style={{ fontWeight: 600 }}>Temperature</span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b' }}>{cropInfo.temperature_celsius}°C</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>{cropInfo.ideal_ranges.temperature}</div>
                  </div>

                  <div style={{ padding: '1rem', borderRadius: '12px', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#16a34a' }}>
                      <Droplets size={20} />
                      <span style={{ fontWeight: 600 }}>Humidity</span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b' }}>{cropInfo.humidity_percent}%</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>{cropInfo.ideal_ranges.humidity}</div>
                  </div>

                  <div style={{ padding: '1rem', borderRadius: '12px', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#16a34a' }}>
                      <Beaker size={20} />
                      <span style={{ fontWeight: 600 }}>pH Level</span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b' }}>{cropInfo.ph}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>{cropInfo.ideal_ranges.ph}</div>
                  </div>

                  <div style={{ padding: '1rem', borderRadius: '12px', border: '2px solid rgba(34, 197, 94, 0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#16a34a' }}>
                      <Wind size={20} />
                      <span style={{ fontWeight: 600 }}>Rainfall</span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b' }}>{cropInfo.rainfall_mm} mm</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>{cropInfo.ideal_ranges.rainfall}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', color: '#94a3b8' }}>
                <Leaf size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1.1rem' }}>Select a crop to view growing conditions</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Crop Recommendation View */
        <div className="weather-grid" style={{ alignItems: 'start' }}>
          {/* Input Form */}
          <div className="card" data-testid="recommendation-form">
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Your Conditions
            </h2>
            <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '0.95rem' }}>Enter your soil and environmental conditions to get crop recommendations</p>

            <form onSubmit={handleRecommendation} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Nitrogen (N)</label>
                <input
                  type="number"
                  value={recommendForm.nitrogen}
                  onChange={(e) => setRecommendForm({...recommendForm, nitrogen: e.target.value})}
                  placeholder="e.g., 90"
                  data-testid="input-nitrogen"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Phosphorus (P)</label>
                <input
                  type="number"
                  value={recommendForm.phosphorus}
                  onChange={(e) => setRecommendForm({...recommendForm, phosphorus: e.target.value})}
                  placeholder="e.g., 45"
                  data-testid="input-phosphorus"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Potassium (K)</label>
                <input
                  type="number"
                  value={recommendForm.potassium}
                  onChange={(e) => setRecommendForm({...recommendForm, potassium: e.target.value})}
                  placeholder="e.g., 42"
                  data-testid="input-potassium"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Temperature (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={recommendForm.temperature}
                  onChange={(e) => setRecommendForm({...recommendForm, temperature: e.target.value})}
                  placeholder="e.g., 25.5"
                  data-testid="input-temperature"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Humidity (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={recommendForm.humidity}
                  onChange={(e) => setRecommendForm({...recommendForm, humidity: e.target.value})}
                  placeholder="e.g., 80"
                  data-testid="input-humidity"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>pH Level</label>
                <input
                  type="number"
                  step="0.1"
                  value={recommendForm.ph}
                  onChange={(e) => setRecommendForm({...recommendForm, ph: e.target.value})}
                  placeholder="e.g., 6.5"
                  data-testid="input-ph"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, color: '#64748b' }}>Rainfall (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={recommendForm.rainfall}
                  onChange={(e) => setRecommendForm({...recommendForm, rainfall: e.target.value})}
                  placeholder="e.g., 200"
                  data-testid="input-rainfall"
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '2px solid rgba(34, 197, 94, 0.2)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" data-testid="get-recommendations-btn" disabled={loading}>
                {loading ? 'Analyzing...' : 'Get Recommendations'}
              </button>
            </form>
          </div>

          {/* Recommendations */}
          <div className="card" data-testid="recommendations-list" style={{ minHeight: '500px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
              Recommended Crops
            </h2>

            {loading ? (
              <div className="loading">
                <div className="spinner"></div>
                Analyzing your conditions...
              </div>
            ) : recommendations.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recommendations.map((rec, index) => (
                  <div
                    key={index}
                    data-testid={`recommendation-${index}`}
                    style={{
                      padding: '1.25rem',
                      borderRadius: '12px',
                      border: '2px solid rgba(34, 197, 94, 0.2)',
                      background: index === 0 ? 'rgba(34, 197, 94, 0.1)' : 'transparent'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#16a34a', textTransform: 'capitalize' }}>
                        {index + 1}. {rec.crop}
                      </h3>
                      <div style={{ 
                        padding: '0.5rem 1rem', 
                        borderRadius: '8px', 
                        background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.9rem'
                      }}>
                        {rec.suitability_score}% Match
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', fontSize: '0.85rem', color: '#64748b' }}>
                      <div><strong>N:</strong> {rec.avg_conditions.nitrogen}</div>
                      <div><strong>P:</strong> {rec.avg_conditions.phosphorus}</div>
                      <div><strong>K:</strong> {rec.avg_conditions.potassium}</div>
                      <div><strong>Temp:</strong> {rec.avg_conditions.temperature}°C</div>
                      <div><strong>Humidity:</strong> {rec.avg_conditions.humidity}%</div>
                      <div><strong>pH:</strong> {rec.avg_conditions.ph}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '400px', color: '#94a3b8' }}>
                <Beaker size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                <p style={{ fontSize: '1.1rem' }}>Enter your conditions to get recommendations</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CropGuidePage;
