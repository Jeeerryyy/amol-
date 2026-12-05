import React from 'react';
import { Upload } from 'lucide-react';

interface MenuVideoPanelProps {
  selectedMenuForVideo: 'main' | 'special';
  onSelectMenu: (menu: 'main' | 'special') => void;
  videoTitle: string;
  onChangeTitle: (val: string) => void;
  videoSubtitle: string;
  onChangeSubtitle: (val: string) => void;
  videoUrl: string;
  onChangeVideoUrl: (val: string) => void;
  onClearVideo: () => void;
  uploadingVideo: boolean;
  isSaving?: boolean;
  onUploadVideo: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => void;
}

export const MenuVideoPanel: React.FC<MenuVideoPanelProps> = ({
  selectedMenuForVideo,
  onSelectMenu,
  videoTitle,
  onChangeTitle,
  videoSubtitle,
  onChangeSubtitle,
  videoUrl,
  onChangeVideoUrl,
  onClearVideo,
  uploadingVideo,
  isSaving = false,
  onUploadVideo,
  onSave,
}) => (
  <div style={{ maxWidth: '800px' }}>
    <div className="admin-card">
      <div className="admin-card-header">
        <h3 className="admin-card-title">Menu Hero Video & Headers</h3>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className={`admin-btn admin-btn-sm ${
              selectedMenuForVideo === 'main' ? 'admin-btn-primary' : 'admin-btn-secondary'
            }`}
            onClick={() => onSelectMenu('main')}
          >
            Main Menu
          </button>
          <button
            type="button"
            className={`admin-btn admin-btn-sm ${
              selectedMenuForVideo === 'special' ? 'admin-btn-primary' : 'admin-btn-secondary'
            }`}
            onClick={() => onSelectMenu('special')}
          >
            Special Menu
          </button>
        </div>
      </div>

      <div className="admin-form-group">
        <label className="admin-label">Menu Title</label>
        <input
          type="text"
          className="admin-input"
          value={videoTitle}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Enter menu title"
        />
      </div>

      <div className="admin-form-group">
        <label className="admin-label">Menu Subtitle</label>
        <input
          type="text"
          className="admin-input"
          value={videoSubtitle}
          onChange={(e) => onChangeSubtitle(e.target.value)}
          placeholder="Enter menu subtitle"
        />
      </div>

      <div className="admin-form-group">
        <label className="admin-label">Hero Video URL (MP4/WebM up to 100MB)</label>
        <input
          type="text"
          className="admin-input"
          value={videoUrl}
          onChange={(e) => onChangeVideoUrl(e.target.value)}
          placeholder="Enter video URL"
        />
      </div>

      <div style={{ marginBottom: '18px' }}>
        <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer' }}>
          <Upload size={14} />
          <span>{uploadingVideo ? 'Uploading Video to Cloudinary...' : 'Upload Video File'}</span>
          <input
            type="file"
            accept="video/mp4,video/webm"
            style={{ display: 'none' }}
            onChange={onUploadVideo}
          />
        </label>
        {videoUrl && (
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            style={{ color: 'var(--admin-danger)', marginLeft: '8px' }}
            onClick={onClearVideo}
          >
            Remove Video
          </button>
        )}
      </div>

      {videoUrl && (
        <div
          style={{
            marginBottom: '20px',
            borderRadius: '12px',
            overflow: 'hidden',
            background: '#000',
            maxHeight: '320px',
          }}
        >
          <video
            src={videoUrl}
            autoPlay
            muted
            loop
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}

      <button type="button" className="admin-btn admin-btn-primary" disabled={isSaving || uploadingVideo} onClick={onSave}>
        {isSaving ? 'Saving...' : 'Save Menu Video & Headers'}
      </button>
    </div>
  </div>
);
