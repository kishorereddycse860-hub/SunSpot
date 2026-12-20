import {
  Sun,
  Moon,
  Search,
  Layers,
  PersonStanding,
  Clock3,
  LocateFixed,
  X,
  ChevronDown,
  Compass,
} from 'lucide-react';

import './MapToolbar.css';

export type MapPanel = 'sunlight' | 'avatar' | 'time' | null;

interface Props {
  locationName: string;
  altitude: number;
  azimuth: number;
  time: Date;
  status: string;
  activePanel: MapPanel;
  onPanelChange: (panel: MapPanel) => void;
  onSearch: () => void;
  onLocate: () => void;
}

export default function MapToolbar({
  locationName,
  altitude,
  azimuth,
  time,
  status,
  activePanel,
  onPanelChange,
  onSearch,
  onLocate,
}: Props) {
  const daytime = altitude > 0;

  function togglePanel(panel: MapPanel) {
    onPanelChange(activePanel === panel ? null : panel);
  }

  const formattedTime = time.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="ss-toolbar">
      {/* Top left section */}

      <div className="ss-top-section">
        <div className="ss-brand">
          <div className="ss-logo">
            <Sun size={25} />
          </div>

          <div>
            <div className="ss-title">SunSpot</div>

            <div className="ss-subtitle">Find your sunshine</div>
          </div>
        </div>

        {/* Location search */}

        <button className="ss-search" onClick={onSearch} type="button">
          <Search size={19} />

          <span>{locationName}</span>

          <ChevronDown size={17} />
        </button>

        {/* Sun information */}

        <div className="ss-weather">
          <div className="ss-weather-row">
            {daytime ? (
              <Sun size={20} color="#fbbf24" />
            ) : (
              <Moon size={20} color="#a5b4fc" />
            )}

            <strong>{daytime ? 'Daytime' : 'Nighttime'}</strong>

            <span className="ss-time">{formattedTime}</span>
          </div>

          <div className="ss-sun-data">
            <span>Altitude {altitude.toFixed(1)}°</span>

            <span>
              <Compass size={14} />
              {azimuth.toFixed(1)}°
            </span>
          </div>

          <div className="ss-status">{status}</div>
        </div>
      </div>

      {/* Bottom navigation */}

      <div className="ss-dock">
        <button
          type="button"
          className={
            activePanel === 'sunlight' ? 'ss-tool ss-active' : 'ss-tool'
          }
          aria-expanded={activePanel === 'sunlight'}
          onClick={() => togglePanel('sunlight')}
        >
          <Layers size={22} />
          <span>Sunlight</span>
        </button>

        <button
          type="button"
          className={activePanel === 'avatar' ? 'ss-tool ss-active' : 'ss-tool'}
          aria-expanded={activePanel === 'avatar'}
          onClick={() => togglePanel('avatar')}
        >
          <PersonStanding size={23} />
          <span>Avatar</span>
        </button>

        <button
          type="button"
          className={activePanel === 'time' ? 'ss-tool ss-active' : 'ss-tool'}
          aria-expanded={activePanel === 'time'}
          onClick={() => togglePanel('time')}
        >
          <Clock3 size={22} />
          <span>Time</span>
        </button>

        <button type="button" className="ss-tool" onClick={onLocate}>
          <LocateFixed size={22} />
          <span>Find Me</span>
        </button>

        {activePanel && (
          <button
            type="button"
            className="ss-close-tool"
            aria-label="Close panel"
            onClick={() => onPanelChange(null)}
          >
            <X size={20} />
          </button>
        )}
      </div>
    </div>
  );
}
