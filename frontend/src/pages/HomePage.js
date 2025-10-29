import { useState, useEffect } from "react";
import axios from "axios";
import { MapPin, Droplets, Wind, Eye, Calendar, ThermometerSun } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const [location, setLocation] = useState("London");
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchWeather = async (loc) => {
    setLoading(true);
    setError("");
    try {
      const [current, forecast] = await Promise.all([
        axios.get(`${API}/weather/current?location=${loc}`),
        axios.get(`${API}/weather/forecast?location=${loc}`)
      ]);
      
      setCurrentWeather(current.data);
      setForecast(forecast.data);
    } catch (err) {
      setError("Failed to fetch weather data. Please check the location.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(location);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchWeather(location);
  };

  return (
    <div className="page-container" data-testid="home-page">
      <div className="page-header">
        <h1 className="page-title" data-testid="page-title">Weather Dashboard</h1>
        <p className="page-subtitle">Real-time weather insights for better farming decisions</p>
      </div>

      {/* Search Bar */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <MapPin size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter city name..."
              data-testid="location-input"
              style={{
                width: '100%',
                padding: '0.875rem 1rem 0.875rem 3rem',
                borderRadius: '12px',
                border: '2px solid rgba(34, 197, 94, 0.2)',
                fontSize: '1rem',
                fontFamily: 'Inter, sans-serif',
                outline: 'none',
                transition: 'border-color 0.3s'
              }}
            />
          </div>
          <button type="submit" className="btn btn-primary" data-testid="search-weather-btn">
            Search
          </button>
        </form>
      </div>

      {error && <div className="error" data-testid="error-message">{error}</div>}

      {loading ? (
        <div className="loading" data-testid="loading-indicator">
          <div className="spinner"></div>
          Loading weather data...
        </div>
      ) : (
        <>
          {/* Current Weather */}
          {currentWeather && (
            <div className="weather-grid">
              <div className="card" data-testid="current-weather-card" style={{
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                color: 'white',
                gridColumn: 'span 2'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <MapPin size={20} />
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }} data-testid="current-location">{currentWeather.location}</h2>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '1rem' }}>
                      <span style={{ fontSize: '4rem', fontWeight: 700, fontFamily: 'Work Sans' }} data-testid="current-temperature">
                        {Math.round(currentWeather.temperature)}°
                      </span>
                      <span style={{ fontSize: '1.25rem', opacity: 0.9 }}>C</span>
                    </div>
                    <p style={{ fontSize: '1.25rem', opacity: 0.95, textTransform: 'capitalize' }} data-testid="current-description">
                      {currentWeather.description}
                    </p>
                    {currentWeather.note && (
                      <p style={{ fontSize: '0.9rem', opacity: 0.8, marginTop: '0.5rem', fontStyle: 'italic' }}>
                        {currentWeather.note}
                      </p>
                    )}
                  </div>
                  <div>
                    {currentWeather.icon && (
                      <img 
                        src={`https://openweathermap.org/img/wn/${currentWeather.icon}@4x.png`}
                        alt="Weather icon"
                        style={{ width: '120px', height: '120px' }}
                        data-testid="weather-icon"
                      />
                    )}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <ThermometerSun size={24} />
                    <div>
                      <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Feels Like</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 600 }} data-testid="feels-like">{Math.round(currentWeather.feels_like)}°C</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Droplets size={24} />
                    <div>
                      <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Humidity</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 600 }} data-testid="humidity">{currentWeather.humidity}%</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Wind size={24} />
                    <div>
                      <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Wind Speed</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 600 }} data-testid="wind-speed">{currentWeather.wind_speed} m/s</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Forecast */}
          {forecast && forecast.forecast && (
            <div style={{ marginTop: '2rem' }}>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1.5rem', fontFamily: 'Work Sans', color: '#16a34a' }}>
                5-Day Forecast
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                {forecast.forecast.map((day, index) => (
                  <div key={index} className="card" data-testid={`forecast-day-${index}`} style={{
                    textAlign: 'center',
                    padding: '1.5rem'
                  }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#16a34a', marginBottom: '0.5rem' }}>
                      {index === 0 ? 'Today' : new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </div>
                    {day.icon && (
                      <img 
                        src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
                        alt="Weather icon"
                        style={{ width: '80px', height: '80px', margin: '0 auto' }}
                      />
                    )}
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0.5rem 0', color: '#1e293b' }}>
                      {Math.round(day.temp_max)}° / {Math.round(day.temp_min)}°
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#64748b', textTransform: 'capitalize' }}>
                      {day.description}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.75rem', color: '#64748b' }}>
                      <Droplets size={16} />
                      <span style={{ fontSize: '0.9rem' }}>{day.humidity}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default HomePage;
